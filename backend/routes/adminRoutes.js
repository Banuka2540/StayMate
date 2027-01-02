import express from 'express'
import {
  listListings,
  listPayments,
  listReservations,
  listUsers,
  overview,
  analytics,
  reviewProvider,
  reviewListing,
  setUserStatus,
} from '../controllers/adminController.js'
import { verifyPayment } from '../controllers/paymentController.js'
import { handleReport, listReports } from '../controllers/reportController.js'
import { protect } from '../middleware/authMiddleware.js'
import { requireRole } from '../middleware/roleMiddleware.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = express.Router()

router.use(protect, requireRole('Admin'))
router.get('/overview', asyncHandler(overview))
router.get('/users', asyncHandler(listUsers))
router.patch('/users/:id/status', asyncHandler(setUserStatus))
router.patch('/users/:id/provider-review', asyncHandler(reviewProvider))
router.get('/listings', asyncHandler(listListings))
router.patch('/listings/:id/review', asyncHandler(reviewListing))
router.get('/reservations', asyncHandler(listReservations))
router.get('/payments', asyncHandler(listPayments))
router.patch('/payments/:id/verify', asyncHandler(verifyPayment))
router.get('/reports', asyncHandler(listReports))
router.patch('/reports/:id/handle', asyncHandler(handleReport))
router.get('/reports/analytics', asyncHandler(analytics))

export default router
