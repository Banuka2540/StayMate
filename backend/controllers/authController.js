import { createHash, timingSafeEqual } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'
import AdminBootstrap from '../models/adminBootstrap.js'
import { ApiError } from '../utils/ApiError.js'
import {
  isStrongPassword,
  isValidEmail,
  cleanString,
  normalizeEmail,
} from '../utils/validation.js'

const adminBootstrapId = 'initial-admin'

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  ...(user.role === 'Provider'
    ? { providerVerificationStatus: user.providerVerificationStatus }
    : {}),
  phone: user.phone,
  university: user.university,
  studentId: user.studentId,
})

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new ApiError(500, 'Authentication is not configured')
  }
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )
}

const setAuthCookie = (res, token) => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `staymate_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`
  )
}

function bootstrapConfigurationIssue() {
  const token = process.env.ADMIN_BOOTSTRAP_TOKEN
  if (typeof token !== 'string' || !token) return 'token_missing'
  if (Buffer.byteLength(token) < 32) return 'token_too_short'
  if (!process.env.JWT_SECRET) return 'authentication_not_configured'
  return ''
}

function isValidBootstrapToken(candidate) {
  const configured = process.env.ADMIN_BOOTSTRAP_TOKEN
  if (typeof candidate !== 'string' || Buffer.byteLength(candidate) > 1024) return false
  const candidateDigest = createHash('sha256').update(candidate).digest()
  const configuredDigest = createHash('sha256').update(configured).digest()
  return timingSafeEqual(candidateDigest, configuredDigest)
}

export async function adminBootstrapStatus(_req, res) {
  const configurationIssue = bootstrapConfigurationIssue()
  if (configurationIssue) {
    return res.json({
      success: true,
      data: { enabled: false, reason: configurationIssue },
    })
  }

  const [adminExists, bootstrapCompleted] = await Promise.all([
    User.exists({ role: 'Admin' }),
    AdminBootstrap.exists({ _id: adminBootstrapId }),
  ])
  const enabled = !adminExists && !bootstrapCompleted
  res.json({
    success: true,
    data: { enabled, reason: enabled ? '' : 'already_initialized' },
  })
}

export async function bootstrapAdmin(req, res) {
  const configurationIssue = bootstrapConfigurationIssue()
  if (configurationIssue) {
    throw new ApiError(503, 'First administrator setup is not configured')
  }
  const { name, email, password, bootstrapToken } = req.body || {}
  if (!isValidBootstrapToken(bootstrapToken)) {
    throw new ApiError(401, 'Invalid administrator setup token')
  }
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    throw new ApiError(400, 'Name must be between 2 and 100 characters')
  }
  if (!isValidEmail(email)) throw new ApiError(400, 'A valid email is required')
  if (!isStrongPassword(password)) {
    throw new ApiError(400, 'Password must be 12–72 bytes and contain a letter and a number')
  }

  const session = await mongoose.startSession()
  let admin
  let token
  try {
    await session.withTransaction(async () => {
      const adminExists = await User.exists({ role: 'Admin' }).session(session)
      const bootstrapCompleted = await AdminBootstrap.exists({ _id: adminBootstrapId }).session(session)
      if (adminExists || bootstrapCompleted) {
        throw new ApiError(409, 'First administrator setup is already complete')
      }

      await AdminBootstrap.create([{ _id: adminBootstrapId }], { session })
      const [createdAdmin] = await User.create([{
        name: name.trim(),
        email: normalizeEmail(email),
        password,
        role: 'Admin',
      }], { session })
      admin = createdAdmin
      token = createToken(createdAdmin)
    })
  } catch (error) {
    if (error?.code === 11000) {
      const emailConflict = Boolean(error.keyPattern?.email || error.keyValue?.email)
      throw new ApiError(
        409,
        emailConflict
          ? 'An account with this email already exists'
          : 'First administrator setup is already complete'
      )
    }
    throw error
  } finally {
    await session.endSession()
  }

  if (!admin || !token) throw new ApiError(500, 'Administrator setup did not complete')
  setAuthCookie(res, token)
  res.status(201).json({
    success: true,
    data: { user: publicUser(admin) },
  })
}

async function createAccount(req, res, role) {
  const { name, email, password } = req.body || {}

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    throw new ApiError(400, 'Name must be between 2 and 100 characters')
  }
  if (!isValidEmail(email)) throw new ApiError(400, 'A valid email is required')
  if (!isStrongPassword(password)) {
    throw new ApiError(400, 'Password must be 12–72 bytes and contain a letter and a number')
  }
  if (Object.hasOwn(req.body || {}, 'role')) {
    throw new ApiError(403, 'Account role is assigned by the registration endpoint')
  }
  for (const [field, maxLength] of [['phone', 30], ['university', 160], ['studentId', 80]]) {
    if (req.body?.[field] !== undefined && typeof req.body[field] !== 'string') {
      throw new ApiError(400, `${field} must be a string`)
    }
    if (typeof req.body?.[field] === 'string' && req.body[field].length > maxLength) {
      throw new ApiError(400, `${field} cannot exceed ${maxLength} characters`)
    }
  }

  const normalizedEmail = normalizeEmail(email)
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
    phone: cleanString(req.body?.phone, 30),
    university: cleanString(req.body?.university, 160),
    studentId: cleanString(req.body?.studentId, 80),
    ...(role === 'Provider' ? { providerVerificationStatus: 'pending' } : {}),
  })
  setAuthCookie(res, createToken(user))

  res.status(201).json({
    success: true,
    data: { user: publicUser(user) },
  })
}

export async function register(req, res) {
  if (req.body?.role && req.body.role !== 'User') {
    throw new ApiError(403, 'Public registration is limited to student and provider accounts')
  }
  return createAccount(req, res, 'User')
}

export async function registerProvider(req, res) {
  if (Object.hasOwn(req.body || {}, 'role')) {
    throw new ApiError(403, 'Provider role is assigned by the provider registration endpoint')
  }
  return createAccount(req, res, 'Provider')
}

export async function login(req, res) {
  const { email, password } = req.body || {}
  if (!isValidEmail(email) || typeof password !== 'string') {
    throw new ApiError(400, 'Email and password are required')
  }

  const user = await User.findOne({ email: normalizeEmail(email) }).select('+password')
  const matches = user && await bcrypt.compare(password, user.password)
  if (!matches || user.status !== 'active') {
    throw new ApiError(401, 'Email or password is incorrect')
  }

  setAuthCookie(res, createToken(user))
  res.json({
    success: true,
    data: { user: publicUser(user) },
  })
}

export function logout(_req, res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `staymate_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  )
  res.json({ success: true, message: 'Signed out successfully' })
}

export function currentUser(req, res) {
  res.json({ success: true, data: { user: publicUser(req.user) } })
}