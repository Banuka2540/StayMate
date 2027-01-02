import express from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  adminBootstrapStatus,
  bootstrapAdmin,
  currentUser,
  login,
  logout,
  register,
  registerProvider,
} from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ success: false, message: 'Too many authentication attempts; try again later' })
  },
})
const adminBootstrapRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ success: false, message: 'Too many administrator setup attempts; try again later' })
  },
})

router.get('/admin/bootstrap-status', asyncHandler(adminBootstrapStatus))
router.post('/admin/bootstrap', adminBootstrapRateLimit, asyncHandler(bootstrapAdmin))
router.post('/register', authRateLimit, asyncHandler(register))
router.post('/providers/register', authRateLimit, asyncHandler(registerProvider))
router.post('/login', authRateLimit, asyncHandler(login))
router.post('/logout', asyncHandler(logout))
router.get('/me', protect, asyncHandler(currentUser))

export default router