import { randomBytes } from 'node:crypto'
import Hostel from '../models/hostel.js'
import Reservation from '../models/reservation.js'
import Room from '../models/room.js'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { cleanString, parsePage, parsePageSize, slugify } from '../utils/validation.js'

const editableFields = [
  'name',
  'description',
  'address',
  'residenceType',
  'genderPreference',
  'priceFrom',
  'amenities',
]

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const makeSlug = async (name) => {
  const base = slugify(name)
  if (!base) throw new ApiError(400, 'Residence name must contain letters or numbers')
  let slug = base
  while (await Hostel.exists({ slug })) {
    slug = `${base}-${randomBytes(3).toString('hex')}`
  }
  return slug
}

export async function listPublic(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const activeProviders = await User.find({
    role: 'Provider',
    status: 'active',
    $or: [
      { providerVerificationStatus: 'approved' },
      { providerVerificationStatus: { $exists: false } },
    ],
  }).distinct('_id')
  const filter = { status: 'approved', provider: { $in: activeProviders } }
  const minPrice = Number(req.query.minPrice)
  const maxPrice = Number(req.query.maxPrice)

  if (req.query.minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) {
    throw new ApiError(400, 'minPrice must be a non-negative number')
  }
  if (req.query.maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
    throw new ApiError(400, 'maxPrice must be a non-negative number')
  }
  if (
    req.query.minPrice !== undefined &&
    req.query.maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    throw new ApiError(400, 'minPrice cannot be greater than maxPrice')
  }
  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    filter.priceFrom = {}
    if (req.query.minPrice !== undefined) filter.priceFrom.$gte = minPrice
    if (req.query.maxPrice !== undefined) filter.priceFrom.$lte = maxPrice
  }

  for (const [key, queryKey, allowedValues] of [
    ['residenceType', 'residenceTypes', ['Student hostel', 'Boarding house', 'Apartment']],
    ['genderPreference', 'genderPreferences', ['Female students', 'Male students', 'Mixed residence']],
  ]) {
    const raw = req.query[queryKey] ?? req.query[key]
    if (raw !== undefined) {
      const selected = (Array.isArray(raw) ? raw : String(raw).split(','))
        .map((value) => cleanString(value, 80))
        .filter(Boolean)
      if (!selected.length || selected.some((value) => !allowedValues.includes(value))) {
        throw new ApiError(400, `${key} is invalid`)
      }
      filter[key] = selected.length === 1 ? selected[0] : { $in: selected }
    }
  }

  const rawRoomTypes = req.query.roomTypes ?? req.query.roomType
  if (rawRoomTypes !== undefined) {
    const roomTypes = (Array.isArray(rawRoomTypes) ? rawRoomTypes : String(rawRoomTypes).split(','))
      .map((value) => cleanString(value, 80))
      .filter(Boolean)
    if (
      !roomTypes.length ||
      roomTypes.some((roomType) => !['Single room', 'Twin sharing', 'Triple sharing'].includes(roomType))
    ) {
      throw new ApiError(400, 'roomType is invalid')
    }
    filter._id = {
      $in: await Room.distinct('hostel', {
        roomType: { $in: roomTypes },
        status: 'available',
        availableBeds: { $gt: 0 },
      }),
    }
  }

  for (const [queryKey, path] of [
    ['area', 'address.area'],
    ['university', 'address.university'],
    ['city', 'address.city'],
  ]) {
    const value = cleanString(req.query[queryKey], 100)
    if (value) filter[path] = { $regex: escapeRegex(value), $options: 'i' }
  }

  const search = cleanString(req.query.q, 100)
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i')
    filter.$or = [
      { name: expression },
      { description: expression },
      { 'address.area': expression },
      { 'address.city': expression },
      { 'address.university': expression },
    ]
  }

  const amenities = typeof req.query.amenities === 'string'
    ? req.query.amenities.split(',').map((item) => cleanString(item, 80)).filter(Boolean)
    : []
  if (amenities.length) filter.amenities = { $all: amenities.slice(0, 10) }

  const sortBy = req.query.sort === 'price'
    ? { priceFrom: 1 }
    : req.query.sort === 'rating'
      ? { rating: -1, reviewCount: -1, createdAt: -1 }
      : { createdAt: -1 }
  const [items, total] = await Promise.all([
    Hostel.find(filter)
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-reviewNote'),
    Hostel.countDocuments(filter),
  ])

  res.json({
    success: true,
    data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  })
}

export async function getPublicBySlug(req, res) {
  const hostel = await Hostel.findOne({ slug: req.params.slug, status: 'approved' })
    .select('-reviewNote')
    .populate('provider', 'name status providerVerificationStatus')
  if (
    !hostel ||
    !hostel.provider ||
    hostel.provider.status !== 'active' ||
    (hostel.provider.providerVerificationStatus &&
      hostel.provider.providerVerificationStatus !== 'approved')
  ) {
    throw new ApiError(404, 'Residence not found')
  }
  res.json({ success: true, data: { hostel } })
}

export async function listMine(req, res) {
  const items = await Hostel.find({ provider: req.user._id }).sort({ updatedAt: -1 })
  res.json({ success: true, data: { items } })
}

export async function create(req, res) {
  const input = req.body || {}
  for (const field of ['name', 'description']) {
    if (typeof input[field] !== 'string' || !input[field].trim()) {
      throw new ApiError(400, `${field} is required`)
    }
  }
  if (!input.address || typeof input.address !== 'object') {
    throw new ApiError(400, 'Residence address is required')
  }

  const hostel = await Hostel.create({
    ...pickHostelInput(input),
    provider: req.user._id,
    slug: await makeSlug(input.name),
    status: 'draft',
  })
  res.status(201).json({ success: true, data: { hostel } })
}

export async function update(req, res) {
  const hostel = await Hostel.findOne({ _id: req.params.id, provider: req.user._id })
  if (!hostel) throw new ApiError(404, 'Residence not found')

  const updates = pickHostelInput(req.body || {})
  if (updates.name && updates.name !== hostel.name) {
    updates.slug = await makeSlug(updates.name)
  }
  Object.assign(hostel, updates)
  if (hostel.status === 'approved' || hostel.status === 'rejected') {
    hostel.status = 'pending'
  }
  hostel.reviewNote = undefined
  await hostel.save()
  res.json({ success: true, data: { hostel } })
}

export async function submitForReview(req, res) {
  const hostel = await Hostel.findOne({ _id: req.params.id, provider: req.user._id })
  if (!hostel) throw new ApiError(404, 'Residence not found')
  if (!['draft', 'rejected'].includes(hostel.status)) {
    throw new ApiError(409, 'Only draft or rejected listings can be submitted')
  }
  hostel.status = 'pending'
  hostel.reviewNote = undefined
  await hostel.save()
  res.json({ success: true, data: { hostel } })
}

export async function remove(req, res) {
  const hostel = await Hostel.findOne({ _id: req.params.id, provider: req.user._id })
  if (!hostel) throw new ApiError(404, 'Residence not found')
  if (await Reservation.exists({
    hostel: hostel._id,
  })) {
    throw new ApiError(409, 'A residence with reservation history cannot be deleted')
  }
  await hostel.deleteOne()
  res.json({ success: true, message: 'Residence deleted successfully' })
}

function pickHostelInput(input) {
  const picked = Object.fromEntries(
    editableFields
      .filter((field) => input[field] !== undefined)
      .map((field) => [field, input[field]])
  )

  if (picked.name !== undefined) picked.name = cleanString(picked.name, 160)
  if (picked.description !== undefined) picked.description = cleanString(picked.description, 4000)
  if (picked.priceFrom !== undefined) {
    picked.priceFrom = Number(picked.priceFrom)
    if (!Number.isFinite(picked.priceFrom) || picked.priceFrom < 1 || picked.priceFrom > 10000000) {
      throw new ApiError(400, 'priceFrom must be between 1 and 10000000')
    }
  }
  if (picked.address !== undefined) {
    const address = picked.address
    if (!address || typeof address !== 'object' || Array.isArray(address)) {
      throw new ApiError(400, 'address must be an object')
    }
    picked.address = {
      line1: cleanString(address.line1, 200),
      city: cleanString(address.city, 100),
      district: cleanString(address.district, 100),
      area: cleanString(address.area, 100),
      university: cleanString(address.university, 160),
    }
    if (!picked.address.line1 || !picked.address.city) {
      throw new ApiError(400, 'address.line1 and address.city are required')
    }
  }
  if (picked.amenities !== undefined) {
    if (!Array.isArray(picked.amenities)) throw new ApiError(400, 'amenities must be an array')
    picked.amenities = [...new Set(picked.amenities.map((item) => cleanString(item, 80)).filter(Boolean))].slice(0, 30)
  }
  return picked
}
