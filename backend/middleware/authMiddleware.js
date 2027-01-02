import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

function readCookie(cookieHeader, name) {
  const prefix = `${name}=`
  const cookie = (cookieHeader || '')
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))
  return cookie ? cookie.slice(prefix.length) : ''
}

export async function protect(req, _res, next) {
  try {
    const authorization = req.get('authorization')
    const bearer = authorization && /^Bearer\s+([^\s]+)$/i.exec(authorization)
    const token = bearer
      ? bearer[1]
      : readCookie(req.get('cookie'), 'staymate_session')
    if (!token || (authorization && !bearer)) {
      throw new ApiError(401, 'Authentication required')
    }

    const secret = process.env.JWT_SECRET
    if (!secret) throw new ApiError(500, 'Authentication is not configured')

    const payload = jwt.verify(token, secret)
    if (typeof payload !== 'object' || !payload.sub) {
      throw new ApiError(401, 'Invalid or expired token')
    }

    const user = await User.findById(payload.sub)
      .select('name email role status providerVerificationStatus phone university studentId')
    if (!user || user.status !== 'active' || user.role !== payload.role) {
      throw new ApiError(401, 'Account is unavailable')
    }

    req.user = user
    next()
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return next(new ApiError(401, 'Invalid or expired token'))
    }
    next(error)
  }
}