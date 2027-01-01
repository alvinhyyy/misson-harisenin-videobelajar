import { mkdirSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import multer from 'multer'
import { v4 as uuidv4 } from 'uuid'
import { badRequest } from '../utils/httpError.js'

// The upload folder sits in the root of the backend app
export const UPLOAD_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads')
mkdirSync(UPLOAD_DIR, { recursive: true })

export const MAX_FILE_SIZE = 2 * 1024 * 1024
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, UPLOAD_DIR),
  // Random name with an extension taken from the checked MIME type, never from the client's file name
  filename: (req, file, callback) => callback(null, `${Date.now()}-${uuidv4()}${IMAGE_TYPES[file.mimetype]}`),
})

const fileFilter = (req, file, callback) => {
  if (!IMAGE_TYPES[file.mimetype]) {
    return callback(badRequest(`File "${file.originalname}" ditolak: hanya gambar JPG, PNG, WEBP atau GIF.`))
  }
  const ext = extname(file.originalname).toLowerCase()
  if (ext && !['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) {
    return callback(badRequest(`Ekstensi "${ext}" tidak diizinkan.`))
  }
  callback(null, true)
}

// Accepts one image in the "file" field of a multipart/form-data body
export const uploadImage = multer({ storage, fileFilter, limits: { fileSize: MAX_FILE_SIZE, files: 1 } }).single('file')
