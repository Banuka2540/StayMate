import express from 'express'
import {
  create,
  getPublicBySlug,
  listMine,
  listPublic,
  remove,
  submitForReview,
  update,
} from '../controllers/hostelController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole, requireVerifiedProvider } from '../middleware/roleMiddleware.js'
import { uploadHostelImages } from '../config/hostelImageUpload.js'
import { addHostelImages } from '../controllers/hostelImageController.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.get('/', asyncHandler(listPublic))
router.get('/mine', protect, requireRole('Provider'), asyncHandler(listMine))
router.post('/', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(create))
router.get('/:slug', asyncHandler(getPublicBySlug))
router.patch('/:id', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(update))
router.post('/:id/submit', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(submitForReview))
router.delete('/:id', protect, requireRole('Provider'), requireVerifiedProvider, asyncHandler(remove))
router.post(
  '/:id/images',
  protect,
  requireRole('Provider'),
  requireVerifiedProvider,
  uploadHostelImages,
  asyncHandler(addHostelImages)
)

export default router
