import express from 'express'
import { createReport } from '../controllers/reportController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.post('/', protect, requireRole('User', 'Provider'), asyncHandler(createReport))

export default router
