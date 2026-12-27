import { pool, withTransaction } from '../config/db.js'
import { badRequest, notFound } from '../utils/httpError.js'

const SORTS = {
  newest: 'c.created_at DESC, c.id DESC',
  oldest: 'c.created_at ASC, c.id ASC',
  price_asc: 'c.price ASC, c.id ASC',
  price_desc: 'c.price DESC, c.id DESC',
  rating_desc: 'c.rating_avg DESC, c.rating_count DESC, c.id ASC',
  title_asc: 'c.title ASC, c.id ASC',
}
export const SORT_OPTIONS = Object.keys(SORTS)

const COURSE_SELECT = `
  SELECT c.id, c.title, c.slug, c.short_description, c.description, c.thumbnail_url,
         c.price, c.original_price, c.discount_ends_at, c.language, c.total_duration_minutes,
         c.rating_avg, c.rating_count, c.is_published, c.created_at, c.updated_at,
         cat.id AS category_id, cat.name AS category_name, cat.slug AS category_slug
  FROM courses c
  JOIN categories cat ON cat.id = c.category_id`

function toCourse(row, tutors = []) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    short_description: row.short_description,
    description: row.description,
    thumbnail_url: row.thumbnail_url,
    price: row.price,
    original_price: row.original_price,
    discount_ends_at: row.discount_ends_at,
    language: row.language,
    total_duration_minutes: row.total_duration_minutes,
    rating_avg: row.rating_avg,
    rating_count: row.rating_count,
    is_published: Boolean(row.is_published),
    category: { id: row.category_id, name: row.category_name, slug: row.category_slug },
    tutors,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

async function findTutorsByCourseIds(ids, db = pool) {
  if (!ids.length) return new Map()
  const [rows] = await db.query(
    `SELECT ct.course_id, ct.is_primary, t.id, t.full_name, t.job_title, t.company, t.avatar_url
     FROM course_tutors ct
     JOIN tutors t ON t.id = ct.tutor_id
     WHERE ct.course_id IN (?)
     ORDER BY ct.course_id, ct.sort_order`,
    [ids],
  )
  const byCourse = new Map(ids.map((id) => [id, []]))
  for (const row of rows) {
    byCourse.get(row.course_id).push({
      id: row.id,
      full_name: row.full_name,
      job_title: row.job_title,
      company: row.company,
      avatar_url: row.avatar_url,
      is_primary: Boolean(row.is_primary),
    })
  }
  return byCourse
}

// Turns "ui ux designer" into "+ui* +ux* +designer*" for MATCH ... IN BOOLEAN MODE
function toFulltextQuery(search) {
  return search
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean)
    .map((word) => `+${word}*`)
    .join(' ')
}

/* SELECT: list with filters, sorting and pagination */
export async function findAll({ category, search, minPrice, maxPrice, published, sort = 'newest', page = 1, limit = 10 }) {
  const where = ['c.deleted_at IS NULL']
  const params = []

  if (category) {
    where.push(/^\d+$/.test(category) ? 'cat.id = ?' : 'cat.slug = ?')
    params.push(category)
  }
  if (search) {
    const query = toFulltextQuery(search)
    if (query) {
      where.push('MATCH(c.title, c.short_description) AGAINST (? IN BOOLEAN MODE)')
      params.push(query)
    }
  }
  if (minPrice !== undefined) {
    where.push('c.price >= ?')
    params.push(minPrice)
  }
  if (maxPrice !== undefined) {
    where.push('c.price <= ?')
    params.push(maxPrice)
  }
  if (published !== undefined) {
    where.push('c.is_published = ?')
    params.push(published)
  }

  const whereSql = `WHERE ${where.join(' AND ')}`
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM courses c JOIN categories cat ON cat.id = c.category_id ${whereSql}`,
    params,
  )
  const [rows] = await pool.query(`${COURSE_SELECT} ${whereSql} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    (page - 1) * limit,
  ])

  const tutors = await findTutorsByCourseIds(rows.map((row) => row.id))
  return {
    courses: rows.map((row) => toCourse(row, tutors.get(row.id))),
    meta: { page, limit, total, total_pages: Math.ceil(total / limit) },
  }
}

/* SELECT by id */
export async function findById(id, db = pool) {
  const [rows] = await db.query(`${COURSE_SELECT} WHERE c.id = ? AND c.deleted_at IS NULL`, [id])
  if (!rows.length) return null
  const tutors = await findTutorsByCourseIds([id], db)
  return toCourse(rows[0], tutors.get(id))
}

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 170)
}

async function uniqueSlug(db, base, excludeId = 0) {
  const [rows] = await db.query('SELECT slug FROM courses WHERE (slug = ? OR slug LIKE ?) AND id <> ?', [base, `${base}-%`, excludeId])
  const taken = new Set(rows.map((row) => row.slug))
  if (!taken.has(base)) return base
  let suffix = 2
  while (taken.has(`${base}-${suffix}`)) suffix++
  return `${base}-${suffix}`
}

async function assertCategoryExists(db, categoryId) {
  const [rows] = await db.query('SELECT id FROM categories WHERE id = ?', [categoryId])
  if (!rows.length) throw badRequest('Validasi gagal.', [{ field: 'category_id', message: `kategori dengan id ${categoryId} tidak ditemukan` }])
}

async function replaceTutors(db, courseId, tutorIds) {
  if (tutorIds.length) {
    const [rows] = await db.query('SELECT id FROM tutors WHERE id IN (?)', [tutorIds])
    const found = new Set(rows.map((row) => row.id))
    const missing = tutorIds.filter((id) => !found.has(id))
    if (missing.length) throw badRequest('Validasi gagal.', [{ field: 'tutor_ids', message: `tutor tidak ditemukan: ${missing.join(', ')}` }])
  }
  await db.query('DELETE FROM course_tutors WHERE course_id = ?', [courseId])
  if (tutorIds.length) {
    const values = tutorIds.map((tutorId, index) => [courseId, tutorId, index === 0, index + 1])
    await db.query('INSERT INTO course_tutors (course_id, tutor_id, is_primary, sort_order) VALUES ?', [values])
  }
}

/* INSERT */
export async function create(data) {
  const { tutor_ids: tutorIds, ...course } = data
  return withTransaction(async (db) => {
    await assertCategoryExists(db, course.category_id)
    course.slug = course.slug ?? (await uniqueSlug(db, slugify(course.title)))
    const [result] = await db.query('INSERT INTO courses SET ?', [course])
    if (tutorIds) await replaceTutors(db, result.insertId, tutorIds)
    return findById(result.insertId, db)
  })
}

/* UPDATE by id (only the sent fields) */
export async function update(id, data) {
  const { tutor_ids: tutorIds, ...changes } = data
  return withTransaction(async (db) => {
    const [rows] = await db.query('SELECT id, price, original_price FROM courses WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [id])
    if (!rows.length) throw notFound(`Kelas dengan id ${id} tidak ditemukan.`)

    const price = changes.price ?? rows[0].price
    const originalPrice = changes.original_price !== undefined ? changes.original_price : rows[0].original_price
    if (originalPrice !== null && originalPrice <= price) {
      throw badRequest('Validasi gagal.', [{ field: 'original_price', message: `harga coret (${originalPrice}) harus lebih besar dari price (${price})` }])
    }
    if (changes.category_id) await assertCategoryExists(db, changes.category_id)

    if (Object.keys(changes).length) {
      await db.query('UPDATE courses SET ? WHERE id = ?', [changes, id])
    }
    if (tutorIds) await replaceTutors(db, id, tutorIds)
    return findById(id, db)
  })
}

/*
 * DELETE by id. Courses that were already bought are referenced by orders/enrollments
 * (ON DELETE RESTRICT), so those are archived with a soft delete instead.
 */
export async function remove(id) {
  const course = await findById(id)
  if (!course) throw notFound(`Kelas dengan id ${id} tidak ditemukan.`)

  try {
    await pool.query('DELETE FROM courses WHERE id = ?', [id])
    return { course, mode: 'deleted' }
  } catch (error) {
    if (error.code !== 'ER_ROW_IS_REFERENCED_2') throw error
    await pool.query('UPDATE courses SET deleted_at = NOW(), is_published = FALSE WHERE id = ?', [id])
    return { course, mode: 'archived' }
  }
}
