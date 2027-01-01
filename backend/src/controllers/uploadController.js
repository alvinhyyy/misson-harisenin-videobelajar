import { open, unlink } from 'node:fs/promises'
import { badRequest } from '../utils/httpError.js'

// First bytes of each allowed format, so a renamed non-image file is rejected
const SIGNATURES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/gif': (b) => b.subarray(0, 4).toString('ascii') === 'GIF8',
  'image/webp': (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
}

async function readHeader(path) {
  const handle = await open(path, 'r')
  try {
    const buffer = Buffer.alloc(12)
    await handle.read(buffer, 0, 12, 0)
    return buffer
  } finally {
    await handle.close()
  }
}

// POST /upload (multipart/form-data, field "file")
export async function upload(req, res) {
  const { file } = req
  if (!file) throw badRequest('File wajib dikirim sebagai form-data dengan key "file".')

  if (!SIGNATURES[file.mimetype](await readHeader(file.path))) {
    await unlink(file.path).catch(() => {})
    throw badRequest('Isi file bukan gambar yang valid.')
  }

  const path = `/uploads/${file.filename}`
  res.status(201).json({
    success: true,
    message: 'Gambar berhasil diunggah.',
    data: {
      filename: file.filename,
      original_name: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path,
      url: `${req.protocol}://${req.get('host')}${path}`,
      uploaded_by: req.user.id,
    },
  })
}
