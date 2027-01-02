import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import User from '../models/User.js'
import connectDB from '../config/db.js'
import { isValidEmail, normalizeEmail } from '../utils/validation.js'

const filename = fileURLToPath(import.meta.url)
const directory = path.dirname(filename)
dotenv.config({ path: path.resolve(directory, '../../.env') })

const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim()
const email = normalizeEmail(process.env.ADMIN_BOOTSTRAP_EMAIL)
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD

try {
  if (!name || name.length < 2 || name.length > 100) {
    throw new Error('ADMIN_BOOTSTRAP_NAME must be between 2 and 100 characters')
  }
  if (!isValidEmail(email)) throw new Error('ADMIN_BOOTSTRAP_EMAIL must be valid')
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new Error('ADMIN_BOOTSTRAP_PASSWORD must be 8–72 bytes long')
  }

  await connectDB()
  if (await User.exists({ role: 'Admin' })) {
    throw new Error('An administrator already exists; bootstrap is disabled')
  }

  await User.create({ name, email, password, role: 'Admin' })
  console.log('Initial administrator created')
} catch (error) {
  console.error('Admin bootstrap failed:', error.message)
  process.exitCode = 1
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}
