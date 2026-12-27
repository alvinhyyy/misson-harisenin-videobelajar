import * as categoryService from '../services/categoryService.js'

// GET /category
export async function list(req, res) {
  const categories = await categoryService.findAll()
  res.json({ success: true, message: 'Daftar kategori berhasil diambil.', data: categories })
}
