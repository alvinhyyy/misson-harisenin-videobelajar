import { pool } from '../config/db.js'

/* SELECT: categories with the number of active courses */
export async function findAll() {
  const [rows] = await pool.query(
    `SELECT cat.id, cat.name, cat.slug, COUNT(c.id) AS course_count
     FROM categories cat
     LEFT JOIN courses c ON c.category_id = cat.id AND c.deleted_at IS NULL
     GROUP BY cat.id, cat.name, cat.slug
     ORDER BY cat.name`,
  )
  return rows
}
