import Hostel from '../models/hostel.js'
import Payment from '../models/payment.js'
import Reservation from '../models/reservation.js'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { cleanString, isValidObjectId, parsePage, parsePageSize } from '../utils/validation.js'

const paginated = async (query, filter, page, limit) => {
  const [items, total] = await Promise.all([
    query.skip((page - 1) * limit).limit(limit),
    query.model.countDocuments(filter),
  ])
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
}

export async function overview(_req, res) {
  const [students, providers, residences, pendingListings, reservations, pendingPayments] =
    await Promise.all([
      User.countDocuments({ role: 'User', status: 'active' }),
      User.countDocuments({ role: 'Provider', status: 'active' }),
      Hostel.countDocuments({ status: 'approved' }),
      Hostel.countDocuments({ status: 'pending' }),
      Reservation.countDocuments(),
      Payment.countDocuments({ status: 'pending' }),
    ])

  res.json({
    success: true,
    data: {
      students,
      providers,
      verifiedResidences: residences,
      listingsAwaitingReview: pendingListings,
      reservations,
      paymentsAwaitingVerification: pendingPayments,
    },
  })
}

export async function listUsers(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const filter = {}
  if (['User', 'Provider', 'Admin'].includes(req.query.role)) filter.role = req.query.role
  if (['active', 'suspended'].includes(req.query.status)) filter.status = req.query.status
  const search = cleanString(req.query.q, 100)
  if (search) {
    const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ name: expression }, { email: expression }]
  }
  const result = await paginated(
    User.find(filter).select('-password').sort({ createdAt: -1 }),
    filter,
    page,
    limit
  )
  res.json({ success: true, data: result })
}

export async function setUserStatus(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid user ID')
  const { status } = req.body || {}
  if (!['active', 'suspended'].includes(status)) {
    throw new ApiError(400, 'status must be active or suspended')
  }
  if (req.params.id.toLowerCase() === req.user._id.toString() && status === 'suspended') {
    throw new ApiError(409, 'You cannot suspend your own administrator account')
  }
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: { status } },
    { new: true, runValidators: true }
  ).select('-password')
  if (!user) throw new ApiError(404, 'User not found')
  res.json({ success: true, data: { user } })
}

export async function reviewProvider(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid user ID')
  const { decision } = req.body || {}
  if (!['approved', 'rejected'].includes(decision)) {
    throw new ApiError(400, 'decision must be approved or rejected')
  }
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'Provider' },
    { $set: { providerVerificationStatus: decision } },
    { new: true, runValidators: true }
  ).select('-password')
  if (!user) throw new ApiError(404, 'Provider not found')
  res.json({ success: true, data: { user } })
}

export async function listListings(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const status = ['draft', 'pending', 'approved', 'rejected', 'suspended'].includes(req.query.status)
    ? req.query.status
    : undefined
  const filter = status ? { status } : {}
  const result = await paginated(
    Hostel.find(filter).populate('provider', 'name email').sort({ createdAt: -1 }),
    filter,
    page,
    limit
  )
  res.json({ success: true, data: result })
}

export async function reviewListing(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid residence ID')
  const { decision, note } = req.body || {}
  if (!['approved', 'rejected'].includes(decision)) {
    throw new ApiError(400, 'decision must be approved or rejected')
  }
  const hostel = await Hostel.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    {
      $set: {
        status: decision,
        reviewNote: cleanString(note, 1000),
      },
    },
    { new: true, runValidators: true }
  )
  if (!hostel) throw new ApiError(404, 'Pending residence not found')
  res.json({ success: true, data: { hostel } })
}

export async function listReservations(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const filter = {}
  if (['pending', 'confirmed', 'declined', 'cancelled', 'completed'].includes(req.query.status)) {
    filter.status = req.query.status
  }
  const result = await paginated(
    Reservation.find(filter)
      .populate('student', 'name email')
      .populate('provider', 'name email')
      .populate('hostel', 'name slug')
      .populate('room', 'name roomType')
      .sort({ createdAt: -1 }),
    filter,
    page,
    limit
  )
  res.json({ success: true, data: result })
}

export async function listPayments(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const filter = {}
  if (['pending', 'paid', 'failed', 'refunded'].includes(req.query.status)) {
    filter.status = req.query.status
  }
  const result = await paginated(
    Payment.find(filter)
      .populate('payer', 'name email')
      .populate('provider', 'name email')
      .populate('reservation', 'reference')
      .sort({ createdAt: -1 }),
    filter,
    page,
    limit
  )
  res.json({ success: true, data: result })
}

export async function analytics(_req, res) {
  const [reservationStates, paymentTotals, topAreas] = await Promise.all([
    Reservation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Payment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          amount: { $sum: '$amount' },
        },
      },
    ]),
    Hostel.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$address.area', residences: { $sum: 1 } } },
      { $sort: { residences: -1 } },
      { $limit: 10 },
    ]),
  ])

  res.json({
    success: true,
    data: {
      generatedAt: new Date(),
      reservationStates,
      paymentTotals,
      topAreas,
    },
  })
}
