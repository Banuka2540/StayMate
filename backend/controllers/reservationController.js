import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Hostel from '../models/hostel.js'
import Reservation from '../models/reservation.js'
import Room from '../models/room.js'
import { ApiError } from '../utils/ApiError.js'
import {
  cleanString,
  isValidEmail,
  isValidObjectId,
  parsePage,
  parsePageSize,
} from '../utils/validation.js'

const addMonths = (date, months) => {
  const result = new Date(date)
  const day = result.getUTCDate()
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate()
  result.setUTCDate(Math.min(day, lastDay))
  return result
}

const makeReference = () =>
  `SM-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`

export async function create(req, res) {
  const { roomId, moveInDate, durationMonths, guest: guestInput } = req.body || {}
  if (!isValidObjectId(roomId)) throw new ApiError(400, 'A valid roomId is required')
  const parsedDuration = Number(durationMonths)
  if (!Number.isInteger(parsedDuration) || parsedDuration < 1 || parsedDuration > 36) {
    throw new ApiError(400, 'durationMonths must be an integer between 1 and 36')
  }
  if (typeof moveInDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(moveInDate)) {
    throw new ApiError(400, 'moveInDate must use YYYY-MM-DD format')
  }

  const startDate = new Date(`${moveInDate}T00:00:00.000Z`)
  if (Number.isNaN(startDate.getTime()) || startDate.toISOString().slice(0, 10) !== moveInDate) {
    throw new ApiError(400, 'moveInDate is not a valid date')
  }
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  if (startDate < today) throw new ApiError(400, 'moveInDate cannot be in the past')

  const guest = {
    name: cleanString(guestInput?.name || req.user.name, 100),
    email: cleanString(guestInput?.email || req.user.email, 254).toLowerCase(),
    phone: cleanString(guestInput?.phone || req.user.phone, 30),
    studentId: cleanString(guestInput?.studentId || req.user.studentId, 80),
    university: cleanString(guestInput?.university || req.user.university, 160),
  }
  if (!guest.name || !isValidEmail(guest.email) || !guest.phone || !guest.university) {
    throw new ApiError(400, 'Guest name, email, phone, and university are required')
  }

  const moveOutDate = addMonths(startDate, parsedDuration)
  const session = await mongoose.startSession()
  let reservation
  try {
    await session.withTransaction(async () => {
      const room = await Room.findOne({
        _id: roomId,
        status: 'available',
        availableBeds: { $gt: 0 },
      }).session(session)
      if (!room) throw new ApiError(404, 'Room is not available')
      const hostel = await Hostel.findOne({ _id: room.hostel, status: 'approved' })
        .populate('provider', 'status providerVerificationStatus')
        .session(session)
      if (
        !hostel ||
        !hostel.provider ||
        !hostel.provider._id.equals(room.provider) ||
        hostel.provider.status !== 'active' ||
        (hostel.provider.providerVerificationStatus &&
          hostel.provider.providerVerificationStatus !== 'approved')
      ) {
        throw new ApiError(404, 'Residence is not available')
      }

      await Room.updateOne(
        { _id: room._id },
        { $inc: { reservationVersion: 1 } },
        { session }
      )
      const overlap = {
        room: room._id,
        status: { $in: ['pending', 'confirmed'] },
        moveInDate: { $lt: moveOutDate },
        moveOutDate: { $gt: startDate },
      }
      if (await Reservation.exists({ ...overlap, student: req.user._id }).session(session)) {
        throw new ApiError(409, 'You already have an active request for this room and period')
      }
      const occupied = await Reservation.countDocuments(overlap).session(session)
      if (occupied >= room.availableBeds) {
        throw new ApiError(409, 'No beds are available for the selected dates')
      }

      const [created] = await Reservation.create([{
        reference: makeReference(),
        student: req.user._id,
        provider: room.provider,
        hostel: hostel._id,
        room: room._id,
        guest,
        moveInDate: startDate,
        moveOutDate,
        durationMonths: parsedDuration,
        monthlyRent: room.pricePerMonth,
        depositAmount: 5000,
      }], { session })
      reservation = created
    })
  } finally {
    await session.endSession()
  }
  res.status(201).json({ success: true, data: { reservation } })
}

export async function listMine(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const filter = req.user.role === 'Provider'
    ? { provider: req.user._id }
    : { student: req.user._id }
  const [items, total] = await Promise.all([
    Reservation.find(filter)
      .populate('hostel', 'name slug address')
      .populate('room', 'name roomType pricePerMonth')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Reservation.countDocuments(filter),
  ])
  res.json({
    success: true,
    data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  })
}

export async function getOne(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid reservation ID')
  const reservation = await Reservation.findById(req.params.id)
    .populate('hostel', 'name slug address')
    .populate('room', 'name roomType pricePerMonth')
  if (!reservation) throw new ApiError(404, 'Reservation not found')
  const owns = reservation.student.equals(req.user._id) || reservation.provider.equals(req.user._id)
  if (!owns && req.user.role !== 'Admin') throw new ApiError(403, 'You cannot view this reservation')
  res.json({ success: true, data: { reservation } })
}

export async function updateStatus(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid reservation ID')
  const { action, note } = req.body || {}
  if (!['confirm', 'decline', 'cancel'].includes(action)) {
    throw new ApiError(400, 'action must be confirm, decline, or cancel')
  }

  if (action === 'confirm' || action === 'decline') {
    if (req.user.role !== 'Provider') throw new ApiError(403, 'Provider access required')
    return updateProviderDecision(req, res, action, note)
  }

  const reservation = await Reservation.findOne({
    _id: req.params.id,
    student: req.user._id,
  })
  if (!reservation) throw new ApiError(404, 'Reservation not found')
  if (!['pending', 'confirmed'].includes(reservation.status)) {
    throw new ApiError(409, 'This reservation cannot be cancelled')
  }
  if (reservation.paymentStatus === 'paid') {
    throw new ApiError(409, 'Paid reservations require a refund review before cancellation')
  }
  reservation.status = 'cancelled'
  await reservation.save()
  res.json({ success: true, data: { reservation } })
}

async function updateProviderDecision(req, res, action, note) {
  const session = await mongoose.startSession()
  let updated
  try {
    await session.withTransaction(async () => {
      const reservation = await Reservation.findOne({
        _id: req.params.id,
        provider: req.user._id,
        status: 'pending',
      }).session(session)
      if (!reservation) throw new ApiError(404, 'Pending reservation not found')

      if (action === 'confirm') {
        const room = await Room.findById(reservation.room).session(session)
        if (!room) throw new ApiError(404, 'Room not found')
        await Room.updateOne(
          { _id: reservation.room },
          { $inc: { reservationVersion: 1 } },
          { session }
        )
        const occupied = await Reservation.countDocuments({
          _id: { $ne: reservation._id },
          room: reservation.room,
          status: 'confirmed',
          moveInDate: { $lt: reservation.moveOutDate },
          moveOutDate: { $gt: reservation.moveInDate },
        }).session(session)
        if (occupied >= room.availableBeds) {
          throw new ApiError(409, 'The room has no remaining beds for part of those dates')
        }
        reservation.status = 'confirmed'
      } else {
        reservation.status = 'declined'
      }

      reservation.providerNote = cleanString(note, 1000)
      updated = await reservation.save({ session })
    })
  } finally {
    await session.endSession()
  }
  res.json({ success: true, data: { reservation: updated } })
}
