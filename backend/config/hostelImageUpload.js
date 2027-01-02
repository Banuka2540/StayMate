import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import multer from 'multer'

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const hostelImageDirectory = path.join(backendDirectory, 'uploads', 'hostels')
const temporaryDirectory = path.join(backendDirectory, 'uploads', '.tmp')

const storage = multer.diskStorage({
  destination(_req, _file, callback) {
    mkdir(temporaryDirectory, { recursive: true })
      .then(() => callback(null, temporaryDirectory))
      .catch(callback)
  },
  filename(_req, _file, callback) {
    callback(null, `${randomUUID()}.upload`)
  },
})

export const uploadHostelImages = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 8,
  },
}).array('images', 8)
