import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { isStrongPassword, pick } from '../utils/validation.js'

const profileFields = ['name', 'phone', 'university', 'studentId']

export async function updateProfile(req, res) {
  const updates = pick(req.body, profileFields)
  if (
    Object.hasOwn(updates, 'name') &&
    (typeof updates.name !== 'string' ||
      updates.name.trim().length < 2 ||
      updates.name.trim().length > 100)
  ) {
    throw new ApiError(400, 'Name must be between 2 and 100 characters')
  }

  for (const field of ['phone', 'university', 'studentId']) {
    if (updates[field] !== undefined && typeof updates[field] !== 'string') {
      throw new ApiError(400, `${field} must be a string`)
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  )
  res.json({ success: true, data: { user } })
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {}
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    throw new ApiError(400, 'Current and new passwords are required')
  }
  if (!isStrongPassword(newPassword)) {
    throw new ApiError(400, 'New password must be 12–72 bytes and contain a letter and a number')
  }

  const user = await User.findById(req.user._id).select('+password')
  if (!user || !await bcrypt.compare(currentPassword, user.password)) {
    throw new ApiError(401, 'Current password is incorrect')
  }

  user.password = newPassword
  await user.save()
  res.json({ success: true, message: 'Password updated successfully' })
}

export async function getMember(req, res) {
  const user = await User.findById(req.params.id).select('-password')
  if (!user) throw new ApiError(404, 'User not found')
  res.json({ success: true, data: { user } })
}
