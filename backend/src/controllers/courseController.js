import * as courseService from '../services/courseService.js'
import { parseId, validateCourse } from '../validators/courseValidator.js'
import { badRequest, notFound } from '../utils/httpError.js'

function parseListQuery(query) {
  const errors = []
  const toInt = (name, min, max, fallback) => {
    if (query[name] === undefined) return fallback
    const value = Number(query[name])
    if (!Number.isInteger(value) || value < min || value > max) {
      errors.push({ field: name, message: `harus bilangan bulat ${min}-${max}` })
      return fallback
    }
    return value
  }

  const options = {
    page: toInt('page', 1, 100000, 1),
    limit: toInt('limit', 1, 50, 10),
    minPrice: toInt('min_price', 0, 4294967295, undefined),
    maxPrice: toInt('max_price', 0, 4294967295, undefined),
    category: query.category?.trim() || undefined,
    search: query.search?.trim() || undefined,
    sort: query.sort ?? 'newest',
  }

  if (!courseService.SORT_OPTIONS.includes(options.sort)) {
    errors.push({ field: 'sort', message: `pilih salah satu: ${courseService.SORT_OPTIONS.join(', ')}` })
  }
  if (query.published !== undefined) {
    if (!['true', 'false'].includes(query.published)) errors.push({ field: 'published', message: 'harus true atau false' })
    else options.published = query.published === 'true'
  }
  if (errors.length) throw badRequest('Query parameter tidak valid.', errors)
  return options
}

// GET /course
export async function list(req, res) {
  const { courses, meta } = await courseService.findAll(parseListQuery(req.query))
  res.json({ success: true, message: 'Daftar kelas berhasil diambil.', data: courses, meta })
}

// GET /course/:id
export async function detail(req, res) {
  const id = parseId(req.params.id)
  const course = await courseService.findById(id)
  if (!course) throw notFound(`Kelas dengan id ${id} tidak ditemukan.`)
  res.json({ success: true, message: 'Detail kelas berhasil diambil.', data: course })
}

// POST /course
export async function create(req, res) {
  const course = await courseService.create(validateCourse(req.body))
  res.status(201).location(`/course/${course.id}`).json({ success: true, message: 'Kelas berhasil ditambahkan.', data: course })
}

// PATCH /course/:id (partial) and PUT /course/:id (all required fields)
export function update({ partial }) {
  return async (req, res) => {
    const id = parseId(req.params.id)
    const course = await courseService.update(id, validateCourse(req.body, { partial }))
    res.json({ success: true, message: 'Kelas berhasil diperbarui.', data: course })
  }
}

// DELETE /course/:id
export async function remove(req, res) {
  const id = parseId(req.params.id)
  const { course, mode } = await courseService.remove(id)
  res.json({
    success: true,
    message:
      mode === 'deleted'
        ? `Kelas "${course.title}" berhasil dihapus.`
        : `Kelas "${course.title}" sudah pernah dibeli, jadi diarsipkan (soft delete) agar riwayat pesanan tetap utuh.`,
    data: { id, mode },
  })
}
