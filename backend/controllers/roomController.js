import Hostel from '../models/hostel.js'
import Reservation from '../models/reservation.js'
import Room from '../models/room.js'
import { ApiError } from '../utils/ApiError.js'
import { cleanString, isValidObjectId } from '../utils/validation.js'

const roomFields = ['name', 'roomType', 'capacity', 'availableBeds', 'pricePerMonth', 'bathroom', 'status']

async function findOwnedHostel(hostelId, providerId) {
  if (!isValidObjectId(hostelId)) throw new ApiError(400, 'Invalid residence ID')
  const hostel = await Hostel.findOne({ _id: hostelId, provider: providerId })
  if (!hostel) throw new ApiError(404, 'Residence not found')
  return hostel
}

function roomInput(input, partial = false) {
  const result = Object.fromEntries(
    roomFields
      .filter((field) => input[field] !== undefined)
      .map((field) => [field, input[field]])
  )

  if (!partial && !result.name) throw new ApiError(400, 'Room name is required')
  if (!partial && !result.roomType) throw new ApiError(400, 'Room type is required')
  if (!partial && result.capacity === undefined) throw new ApiError(400, 'Room capacity is required')
  if (!partial && result.pricePerMonth === undefined) throw new ApiError(400, 'Monthly price is required')

  if (result.name !== undefined) {
    result.name = cleanString(result.name, 80)
    if (!result.name) throw new ApiError(400, 'Room name cannot be empty')
  }
  for (const field of ['capacity', 'availableBeds', 'pricePerMonth']) {
    if (result[field] !== undefined) {
      result[field] = Number(result[field])
      if (!Number.isInteger(result[field]) && field !== 'pricePerMonth') {
        throw new ApiError(400, `${field} must be an integer`)
      }
      if (!Number.isFinite(result[field]) || result[field] < 0) {
        throw new ApiError(400, `${field} must be a non-negative number`)
      }
      if (field === 'pricePerMonth' && result[field] === 0) {
        throw new ApiError(400, 'pricePerMonth must be greater than zero')
      }
      if (field === 'pricePerMonth' && result[field] > 10000000) {
        throw new ApiError(400, 'pricePerMonth cannot exceed 10000000')
      }
      if (field === 'capacity' && result[field] > 12) {
        throw new ApiError(400, 'capacity cannot exceed 12')
      }
      if (field === 'availableBeds' && result[field] > 12) {
        throw new ApiError(400, 'availableBeds cannot exceed 12')
      }
    }
  }
  if (result.capacity !== undefined && result.capacity < 1) {
    throw new ApiError(400, 'capacity must be at least one')
  }
  if (
    result.capacity !== undefined &&
    result.availableBeds !== undefined &&
    result.availableBeds > result.capacity
  ) {
    throw new ApiError(400, 'availableBeds cannot exceed capacity')
  }
  return result
}

export async function listForHostel(req, res) {
  if (!isValidObjectId(req.params.hostelId)) throw new ApiError(400, 'Invalid residence ID')
  const hostel = await Hostel.findOne({
    _id: req.params.hostelId,
    status: 'approved',
  }).populate('provider', 'status providerVerificationStatus')
  if (
    !hostel ||
    !hostel.provider ||
    hostel.provider.status !== 'active' ||
    (hostel.provider.providerVerificationStatus &&
      hostel.provider.providerVerificationStatus !== 'approved')
  ) {
    throw new ApiError(404, 'Residence not found')
  }

  const rooms = await Room.find({
    hostel: hostel._id,
    status: 'available',
    availableBeds: { $gt: 0 },
  }).sort({ pricePerMonth: 1 })
  res.json({ success: true, data: { rooms } })
}

export async function listMine(req, res) {
  const rooms = await Room.find({ provider: req.user._id })
    .populate('hostel', 'name slug status')
    .sort({ updatedAt: -1 })
  res.json({ success: true, data: { rooms } })
}

export async function create(req, res) {
  const { hostelId, ...body } = req.body || {}
  const hostel = await findOwnedHostel(hostelId, req.user._id)
  const input = roomInput(body)
  if (input.availableBeds === undefined) input.availableBeds = input.capacity

  const room = await Room.create({
    ...input,
    hostel: hostel._id,
    provider: req.user._id,
  })
  res.status(201).json({ success: true, data: { room } })
}

export async function update(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid room ID')
  const room = await Room.findOne({ _id: req.params.id, provider: req.user._id })
  if (!room) throw new ApiError(404, 'Room not found')

  const updates = roomInput(req.body || {}, true)
  const capacity = updates.capacity ?? room.capacity
  const availableBeds = updates.availableBeds ?? room.availableBeds
  if (availableBeds > capacity) {
    throw new ApiError(400, 'availableBeds cannot exceed capacity')
  }
  if (updates.capacity !== undefined) {
    const activeCount = await Reservation.countDocuments({
      room: room._id,
      status: { $in: ['pending', 'confirmed'] },
    })
    if (updates.capacity < activeCount) {
      throw new ApiError(409, 'Capacity cannot be lower than active reservations')
    }
  }
  if (updates.availableBeds !== undefined) {
    const activeCount = await Reservation.countDocuments({
      room: room._id,
      status: { $in: ['pending', 'confirmed'] },
    })
    if (updates.availableBeds < activeCount) {
      throw new ApiError(409, 'Available beds cannot be lower than active reservations')
    }
  }

  Object.assign(room, updates)
  await room.save()
  res.json({ success: true, data: { room } })
}

export async function remove(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid room ID')
  const room = await Room.findOne({ _id: req.params.id, provider: req.user._id })
  if (!room) throw new ApiError(404, 'Room not found')
  if (await Reservation.exists({
    room: room._id,
  })) {
    throw new ApiError(409, 'A room with reservation history cannot be deleted')
  }
  await room.deleteOne()
  res.json({ success: true, message: 'Room deleted successfully' })
}
