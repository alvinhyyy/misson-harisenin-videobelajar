import { badRequest } from '../utils/httpError.js'

const INT_UNSIGNED_MAX = 4294967295
const SMALLINT_UNSIGNED_MAX = 65535

const isInteger = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
const isText = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.trim().length <= max

// Field rules mirror the columns of the `courses` table (see database/scripts/model.mjs)
const rules = {
  category_id: { required: true, check: (v) => isInteger(v, 1, SMALLINT_UNSIGNED_MAX), message: 'harus berupa bilangan bulat positif (id kategori)' },
  title: { required: true, check: (v) => isText(v, 5, 150), message: 'harus berupa teks 5-150 karakter' },
  slug: { check: (v) => typeof v === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v.length <= 180, message: 'hanya huruf kecil, angka, dan tanda hubung (maks. 180 karakter)' },
  short_description: { required: true, check: (v) => isText(v, 1, 255), message: 'harus berupa teks 1-255 karakter' },
  description: { required: true, check: (v) => isText(v, 1, 65535), message: 'harus berupa teks yang tidak kosong' },
  thumbnail_url: { required: true, check: (v) => isText(v, 1, 500), message: 'harus berupa teks/URL maks. 500 karakter' },
  price: { required: true, check: (v) => isInteger(v, 0, INT_UNSIGNED_MAX), message: 'harus berupa bilangan bulat Rupiah >= 0' },
  original_price: { nullable: true, check: (v) => isInteger(v, 0, INT_UNSIGNED_MAX), message: 'harus berupa bilangan bulat Rupiah atau null' },
  discount_ends_at: { nullable: true, check: (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v)), message: 'harus berupa tanggal ISO 8601 atau null' },
  language: { check: (v) => isText(v, 1, 30), message: 'harus berupa teks 1-30 karakter' },
  total_duration_minutes: { check: (v) => isInteger(v, 0, SMALLINT_UNSIGNED_MAX), message: 'harus berupa bilangan bulat 0-65535' },
  is_published: { check: (v) => typeof v === 'boolean', message: 'harus berupa true atau false' },
  tutor_ids: { check: (v) => Array.isArray(v) && v.every((id) => isInteger(id, 1, INT_UNSIGNED_MAX)) && new Set(v).size === v.length, message: 'harus berupa array id tutor yang unik' },
}

export const COURSE_FIELDS = Object.keys(rules)

// partial = true for PATCH (only the sent fields are validated)
export function validateCourse(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Body request harus berupa objek JSON.')
  }

  const errors = []
  const data = {}

  for (const key of Object.keys(body)) {
    if (!rules[key]) errors.push({ field: key, message: 'field tidak dikenal' })
  }

  for (const [field, rule] of Object.entries(rules)) {
    const value = body[field]
    if (value === undefined) {
      if (rule.required && !partial) errors.push({ field, message: 'wajib diisi' })
      continue
    }
    if (value === null) {
      if (rule.nullable) data[field] = null
      else errors.push({ field, message: 'tidak boleh null' })
      continue
    }
    if (!rule.check(value)) {
      errors.push({ field, message: rule.message })
      continue
    }
    data[field] = typeof value === 'string' ? value.trim() : value
  }

  if (data.original_price != null && data.price != null && data.original_price <= data.price) {
    errors.push({ field: 'original_price', message: 'harga coret harus lebih besar dari price' })
  }
  if (partial && !errors.length && Object.keys(data).length === 0) {
    errors.push({ field: null, message: 'kirim minimal satu field yang ingin diubah' })
  }
  if (errors.length) throw badRequest('Validasi gagal.', errors)

  if (data.discount_ends_at) data.discount_ends_at = new Date(data.discount_ends_at)
  return data
}

export function parseId(value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id < 1 || String(id) !== String(value)) {
    throw badRequest('Parameter id harus berupa bilangan bulat positif.')
  }
  return id
}
