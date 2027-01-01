import multer from 'multer'
import { HttpError } from '../utils/httpError.js'
import { MAX_FILE_SIZE } from '../services/uploadService.js'

// MySQL error codes that are caused by the request, not by the server
const MYSQL_ERRORS = {
  ER_DUP_ENTRY: { status: 409, message: 'Data dengan nilai unik yang sama sudah ada.' },
  ER_NO_REFERENCED_ROW_2: { status: 400, message: 'Data relasi (foreign key) tidak ditemukan.' },
  ER_ROW_IS_REFERENCED_2: { status: 409, message: 'Data masih dipakai oleh data lain.' },
  ER_CHECK_CONSTRAINT_VIOLATED: { status: 400, message: 'Data melanggar aturan validasi database.' },
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: { status: 400, message: 'Format nilai tidak valid.' },
  WARN_DATA_TRUNCATED: { status: 400, message: 'Nilai tidak sesuai tipe kolom.' },
}

export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.` })
}

export function errorHandler(error, req, res, _next) {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Body request bukan JSON yang valid.' })
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: `Ukuran file maksimal ${MAX_FILE_SIZE / 1024 / 1024} MB.` })
    }
    const message = error.code === 'LIMIT_UNEXPECTED_FILE' ? `Kirim satu gambar dengan key "file" (diterima: "${error.field}").` : error.message
    return res.status(400).json({ success: false, message })
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ success: false, message: error.message, ...(error.details && { errors: error.details }) })
  }

  const mapped = MYSQL_ERRORS[error.code]
  if (mapped) {
    return res.status(mapped.status).json({ success: false, message: mapped.message, detail: error.sqlMessage })
  }

  if (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR' || error.code === 'ER_BAD_DB_ERROR') {
    console.error('[db]', error.code, error.message)
    return res.status(503).json({ success: false, message: 'Database tidak dapat diakses. Periksa konfigurasi .env dan pastikan MySQL berjalan.' })
  }

  console.error(error)
  return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' })
}
