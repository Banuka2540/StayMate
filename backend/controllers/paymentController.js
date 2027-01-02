import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Payment from '../models/payment.js'
import Reservation from '../models/reservation.js'
import { ApiError } from '../utils/ApiError.js'
import { isValidObjectId, parsePage, parsePageSize } from '../utils/validation.js'

const makeReference = () =>
  `PAY-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`

export async function createPayment(req, res) {
  const { reservationId, purpose, method, billingPeriod } = req.body || {}
  if (!isValidObjectId(reservationId)) throw new ApiError(400, 'A valid reservationId is required')
  if (!['reservation_deposit', 'monthly_rent'].includes(purpose)) {
    throw new ApiError(400, 'purpose must be reservation_deposit or monthly_rent')
  }
  if (!['card', 'bank_transfer', 'cash'].includes(method)) {
    throw new ApiError(400, 'method must be card, bank_transfer, or cash')
  }

  const reservation = await Reservation.findOne({
    _id: reservationId,
    student: req.user._id,
    status: { $in: ['pending', 'confirmed'] },
  })
  if (!reservation) throw new ApiError(404, 'Active reservation not found')
  if (purpose === 'monthly_rent') {
    if (reservation.status !== 'confirmed') {
      throw new ApiError(409, 'Monthly rent can only be recorded for a confirmed reservation')
    }
    if (reservation.paymentStatus !== 'paid') {
      throw new ApiError(409, 'The reservation deposit must be verified before monthly rent')
    }
    if (typeof billingPeriod !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(billingPeriod)) {
      throw new ApiError(400, 'billingPeriod must use YYYY-MM format')
    }
    const periodStart = new Date(`${billingPeriod}-01T00:00:00.000Z`)
    const nextPeriodStart = new Date(periodStart)
    nextPeriodStart.setUTCMonth(nextPeriodStart.getUTCMonth() + 1)
    if (
      periodStart >= reservation.moveOutDate ||
      nextPeriodStart <= reservation.moveInDate
    ) {
      throw new ApiError(400, 'billingPeriod must overlap the reservation dates')
    }
  }
  if (purpose === 'reservation_deposit' && reservation.paymentStatus === 'paid') {
    throw new ApiError(409, 'The reservation deposit has already been paid')
  }

  const session = await mongoose.startSession()
  let payment
  let reusedPending = false
  try {
    await session.withTransaction(async () => {
      const currentReservation = await Reservation.findOne({
        _id: reservation._id,
        student: req.user._id,
        status: { $in: ['pending', 'confirmed'] },
      }).session(session)
      if (!currentReservation) throw new ApiError(404, 'Active reservation not found')
      if (purpose === 'reservation_deposit' && currentReservation.paymentStatus === 'paid') {
        throw new ApiError(409, 'The reservation deposit has already been paid')
      }
      if (
        purpose === 'monthly_rent' &&
        (currentReservation.status !== 'confirmed' || currentReservation.paymentStatus !== 'paid')
      ) {
        throw new ApiError(409, 'A confirmed reservation with a verified deposit is required')
      }

      const existing = await Payment.findOne({
        reservation: currentReservation._id,
        purpose,
        billingPeriod: purpose === 'monthly_rent' ? billingPeriod : { $exists: false },
      }).session(session)
      if (existing) {
        if (existing.status !== 'pending') {
          throw new ApiError(409, `A payment for this ${purpose === 'monthly_rent' ? 'billing period' : 'deposit'} already exists`)
        }
        payment = existing
        reusedPending = true
        return
      }

      const firstMonth = currentReservation.moveInDate.toISOString().slice(0, 7)
      const amount = purpose === 'reservation_deposit'
        ? currentReservation.depositAmount
        : Math.max(
          0,
          currentReservation.monthlyRent -
            (billingPeriod === firstMonth ? currentReservation.depositAmount : 0)
        )
      if (amount === 0) {
        throw new ApiError(409, 'No rent balance is due for this billing period')
      }

      const [created] = await Payment.create([{
        reference: makeReference(),
        reservation: currentReservation._id,
        payer: req.user._id,
        provider: currentReservation.provider,
        purpose,
        billingPeriod: purpose === 'monthly_rent' ? billingPeriod : undefined,
        amount,
        method,
        status: 'pending',
      }], { session })
      payment = created
      if (purpose === 'reservation_deposit') {
        currentReservation.paymentStatus = 'pending'
        await currentReservation.save({ session })
      }
    })
  } finally {
    await session.endSession()
  }

  res.status(reusedPending ? 200 : 201).json({
    success: true,
    data: { payment },
    message: reusedPending
      ? 'A pending payment record already exists'
      : 'Payment record created as pending. No card details are accepted or charged.',
  })
}

export async function listMine(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const filter = req.user.role === 'Provider'
    ? { provider: req.user._id }
    : { payer: req.user._id }
  const [items, total] = await Promise.all([
    Payment.find(filter)
      .populate('payer', 'name')
      .populate('reservation', 'reference purpose status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Payment.countDocuments(filter),
  ])
  res.json({
    success: true,
    data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  })
}

export async function verifyPayment(req, res) {
  throw new ApiError(
    503,
    'Payment verification is unavailable until a trusted payment gateway is configured'
  )
}
