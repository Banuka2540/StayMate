import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import { open } from 'node:fs/promises'
import path from 'node:path'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import hostelRoutes from './routes/hostelRoutes.js'
import roomRoutes from './routes/roomRoutes.js'
import reservationRoutes from './routes/reservationRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import { hostelImageDirectory } from './config/hostelImageUpload.js'
import { ApiError } from './utils/ApiError.js'
import { detectImageFormat } from './utils/imageFormat.js'

const app = express()
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
)

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true)
    return callback(new ApiError(403, 'Origin is not allowed'))
  },
  credentials: true,
}))
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')

  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  const hasSessionCookie = (req.get('cookie') || '')
    .split(';')
    .some((cookie) => cookie.trim().startsWith('staymate_session='))
  if (isMutation && hasSessionCookie && !allowedOrigins.has(req.get('origin'))) {
    return next(new ApiError(403, 'Request origin is not allowed'))
  }
  next()
})
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false, limit: '1mb' }))
app.use('/uploads/hostels', async (req, res, next) => {
  if (!['GET', 'HEAD'].includes(req.method)) return next()

  try {
    const requestPath = decodeURIComponent(req.path)
    const filePath = path.resolve(hostelImageDirectory, `.${requestPath}`)
    const relativePath = path.relative(hostelImageDirectory, filePath)
    if (
      relativePath === '..' ||
      relativePath.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relativePath)
    ) {
      return next()
    }

    const fileHandle = await open(filePath, 'r')
    let format
    try {
      const header = Buffer.alloc(12)
      const { bytesRead } = await fileHandle.read(header, 0, header.length, 0)
      format = detectImageFormat(header.subarray(0, bytesRead))
    } finally {
      await fileHandle.close()
    }
    if (format) res.locals.hostelImageContentType = format.contentType
    return next()
  } catch (error) {
    if (['ENOENT', 'EISDIR'].includes(error.code) || error instanceof URIError) return next()
    return next(error)
  }
})
app.use('/uploads/hostels', express.static(hostelImageDirectory, {
  dotfiles: 'deny',
  index: false,
  maxAge: 0,
  setHeaders(res) {
    if (res.locals.hostelImageContentType) {
      res.setHeader('Content-Type', res.locals.hostelImageContentType)
    }
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('X-Content-Type-Options', 'nosniff')
  },
}))

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'StayMate API is running' })
})

app.get('/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({
    success: connected,
    database: connected ? 'connected' : 'disconnected',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/hostels', hostelRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/reservations', reservationRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/reports', reportRoutes)

app.use((_req, _res, next) => next(new ApiError(404, 'Route not found')))

app.use((error, _req, res, _next) => {
  if (error?.name === 'MulterError') {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE'
    return res.status(tooLarge ? 413 : 400).json({
      success: false,
      message: tooLarge ? 'Image exceeds the 5 MB limit' : 'Invalid image upload',
    })
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' })
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body contains invalid JSON' })
  }
  if (error?.code === 11000) {
    return res.status(409).json({ success: false, message: 'A record with these details already exists' })
  }
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: 'Request validation failed' })
  }
  if (error?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier or value' })
  }

  const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : 500
  if (statusCode >= 500) console.error('API error:', error)
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error' : error.message,
    ...(error?.details ? { details: error.details } : {}),
  })
})

export default app
