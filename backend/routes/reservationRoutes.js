import express from 'express'
import {
  create,
  getOne,
  listMine,
  updateStatus,
} from '../controllers/reservationController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole, requireVerifiedProvider } from '../middleware/roleMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.use(protect)
router.get('/', requireRole('User', 'Provider'), asyncHandler(listMine))
router.post('/', requireRole('User'), asyncHandler(create))
router.patch('/:id/status', requireRole('User', 'Provider'), requireVerifiedProvider, asyncHandler(updateStatus))
router.get('/:id', requireRole('User', 'Provider', 'Admin'), asyncHandler(getOne))

export default router
