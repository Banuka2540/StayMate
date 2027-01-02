import Report from '../models/report.js'
import Hostel from '../models/hostel.js'
import { ApiError } from '../utils/ApiError.js'
import { cleanString, isValidObjectId, parsePage, parsePageSize } from '../utils/validation.js'

const reportCategories = ['inaccurate_listing', 'safety_concern', 'fraud', 'other']

export async function createReport(req, res) {
  const { hostelId, category, description } = req.body || {}
  if (!isValidObjectId(hostelId)) throw new ApiError(400, 'A valid hostelId is required')
  if (!reportCategories.includes(category)) throw new ApiError(400, 'A valid report category is required')
  const cleanedDescription = cleanString(description, 2000)
  if (cleanedDescription.length < 10) {
    throw new ApiError(400, 'Report description must be at least 10 characters')
  }

  const hostel = await Hostel.findOne({ _id: hostelId, status: 'approved' }).select('_id')
  if (!hostel) throw new ApiError(404, 'Residence not found')

  const report = await Report.create({
    targetType: 'hostel',
    target: hostel._id,
    reportedBy: req.user._id,
    category,
    description: cleanedDescription,
  })
  res.status(201).json({ success: true, data: { report } })
}

export async function listReports(req, res) {
  const page = parsePage(req.query.page)
  const limit = parsePageSize(req.query.limit)
  const status = req.query.status === undefined ? 'open' : req.query.status
  if (!['open', 'handled', 'all'].includes(status)) {
    throw new ApiError(400, 'status must be open, handled, or all')
  }
  const filter = status === 'all' ? {} : { status }
  const [items, total] = await Promise.all([
    Report.find(filter)
      .populate('target', 'name slug status')
      .populate('reportedBy', 'name email')
      .populate('handledBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Report.countDocuments(filter),
  ])
  res.json({
    success: true,
    data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  })
}

export async function handleReport(req, res) {
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid report ID')
  const resolutionNote = cleanString(req.body?.resolutionNote, 1000)
  const report = await Report.findOneAndUpdate(
    { _id: req.params.id, status: 'open' },
    {
      $set: {
        status: 'handled',
        handledBy: req.user._id,
        handledAt: new Date(),
        resolutionNote,
      },
    },
    { new: true, runValidators: true }
  )
    .populate('target', 'name slug status')
    .populate('reportedBy', 'name email')
    .populate('handledBy', 'name')
  if (!report) throw new ApiError(409, 'Report is missing or has already been handled')
  res.json({ success: true, data: { report } })
}
