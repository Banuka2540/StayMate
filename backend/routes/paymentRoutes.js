import express from 'express'
import { createPayment, listMine } from '../controllers/paymentController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.use(protect)
router.get('/', requireRole('User', 'Provider'), asyncHandler(listMine))
router.post('/', requireRole('User'), asyncHandler(createPayment))

export default router
