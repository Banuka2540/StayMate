import express from 'express'
import { changePassword, getMember, updateProfile } from '../controllers/userController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.patch('/me', protect, asyncHandler(updateProfile))
router.patch('/me/password', protect, asyncHandler(changePassword))
router.get('/:id', protect, requireRole('Admin'), asyncHandler(getMember))

export default router