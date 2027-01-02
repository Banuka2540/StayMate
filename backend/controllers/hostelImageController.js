import { randomUUID } from 'node:crypto'
import { readFile, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import Hostel from '../models/hostel.js'
import { hostelImageDirectory } from '../config/hostelImageUpload.js'
import { ApiError } from '../utils/ApiError.js'
import { detectImageFormat } from '../utils/imageFormat.js'
import { isValidObjectId } from '../utils/validation.js'

export async function addHostelImages(req, res) {
  const files = req.files || []
  if (!files.length) throw new ApiError(400, 'At least one image is required')
  if (!isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid residence ID')

  const movedFiles = []
  try {
    const hostel = await Hostel.findOne({
      _id: req.params.id,
      provider: req.user._id,
    })
    if (!hostel) throw new ApiError(404, 'Residence not found')
    if (hostel.images.length + files.length > 12) {
      throw new ApiError(400, 'A residence can have at most 12 images')
    }

    const imageUrls = []
    for (const file of files) {
      const format = detectImageFormat(await readFile(file.path))
      if (!format) throw new ApiError(400, 'Only valid JPEG, PNG, and WebP image content is accepted')

      const filename = `${randomUUID()}.${format.extension}`
      const destination = path.join(hostelImageDirectory, filename)
      await rename(file.path, destination)
      movedFiles.push(destination)
      imageUrls.push(`/uploads/hostels/${filename}`)
    }

    hostel.images.push(...imageUrls)
    await hostel.save()
    res.status(201).json({ success: true, data: { images: imageUrls, hostel } })
  } catch (error) {
    await Promise.all(movedFiles.map((file) => rm(file, { force: true })))
    throw error
  } finally {
    await Promise.all(files.map((file) => rm(file.path, { force: true })))
  }
}
