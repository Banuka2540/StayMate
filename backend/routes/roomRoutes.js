import express from 'express'
import {
  create,
  listForHostel,
  listMine,
  remove,
  update,
} from '../controllers/roomController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole, requireVerifiedProvider } from '../middleware/roleMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.get('/mine', protect, requireRole('Provider'), asyncHandler(listMine))
router.get('/hostel/:hostelId', asyncHandler(listForHostel))
router.post('/', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(create))
router.patch('/:id', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(update))
router.delete('/:id', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(remove))

export default router
