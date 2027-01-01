// Creates the edu_course database from the BE 1A schema and fills it with sample data.
// Usage: npm run db:setup            (fails if the tables already exist)
//        npm run db:setup -- --reset (drops the database first)
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcrypt'
import mysql from 'mysql2/promise'
import { seedCategories, seedCourses, seedPaymentMethods, seedTutors } from './seed-data.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const reset = process.argv.includes('--reset')
const DEMO_PASSWORD = 'Password123'
const database = process.env.DB_NAME ?? 'edu_course'
if (!/^[a-zA-Z0-9_]+$/.test(database)) throw new Error('DB_NAME may only contain letters, numbers and underscores')

// 1. Generate schema.sql from the BE 1A model so the API always uses the documented schema
execFileSync(process.execPath, [join(ROOT, 'database', 'scripts', 'build.mjs'), 'sql'], { stdio: 'inherit' })
const schema = readFileSync(join(ROOT, 'database', 'schema.sql'), 'utf8')
  .replace(/CREATE DATABASE IF NOT EXISTS edu_course/, `CREATE DATABASE IF NOT EXISTS ${database}`)
  .replace(/USE edu_course;/, `USE ${database};`)

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  multipleStatements: true,
})

try {
  if (reset) {
    await connection.query(`DROP DATABASE IF EXISTS ${database}`)
    console.log(`Dropped database ${database}`)
  } else {
    const [rows] = await connection.query('SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?', [database])
    if (rows[0].n > 0) {
      console.error(`Database ${database} already has tables. Run "npm run db:setup -- --reset" to recreate it (this deletes its data).`)
      process.exit(1)
    }
  }

  // 2. Create tables
  await connection.query(schema)
  console.log(`Created database ${database} with the BE 1A schema`)

  // 3. Sample data
  await connection.beginTransaction()
  await connection.query('INSERT INTO categories (name, slug) VALUES ?', [seedCategories.map((c) => [c.name, c.slug])])
  await connection.query('INSERT INTO tutors (full_name, job_title, company, avatar_url) VALUES ?', [
    seedTutors.map((t) => [t.full_name, t.job_title, t.company, t.avatar_url]),
  ])
  await connection.query(
    `INSERT INTO courses (category_id, title, slug, short_description, description, thumbnail_url, price, original_price,
       total_duration_minutes, rating_avg, rating_count, is_published, created_at) VALUES ?`,
    [
      seedCourses.map((c) => [
        c.category_id, c.title, c.slug, c.short_description, c.description, c.thumbnail_url, c.price, c.original_price,
        c.total_duration_minutes, c.rating_avg, c.rating_count, true, c.created_at,
      ]),
    ],
  )
  await connection.query('INSERT INTO course_tutors (course_id, tutor_id, is_primary, sort_order) VALUES ?', [
    seedCourses.map((c) => [c.id, c.tutor_id, true, 1]),
  ])
  await connection.query('INSERT INTO payment_methods (code, name, type, va_prefix, sort_order) VALUES ?', [
    seedPaymentMethods.map((m) => [m.code, m.name, m.type, m.va_prefix, m.sort_order]),
  ])

  // A verified demo student (local sample data only) who already bought course 1,
  // so POST /login works right away and DELETE /course/1 shows the soft delete path.
  const [user] = await connection.query(
    `INSERT INTO users (full_name, username, email, phone_number, password_hash, email_verified_at)
     VALUES ('Jennie Ruby Jane', 'rubyjane', 'rubyjane@gmail.com', '81234567890', ?, NOW())`,
    [await bcrypt.hash(DEMO_PASSWORD, 10)],
  )
  const [order] = await connection.query(
    "INSERT INTO orders (user_id, course_id, invoice_number, course_price, admin_fee, total_amount, status, paid_at) VALUES (?, 1, 'HEL/VI/10062023', ?, 7000, ?, 'paid', NOW())",
    [user.insertId, seedCourses[0].price, seedCourses[0].price + 7000],
  )
  await connection.query('INSERT INTO enrollments (user_id, course_id, order_id) VALUES (?, 1, ?)', [user.insertId, order.insertId])
  await connection.commit()

  console.log(`Seeded ${seedCategories.length} categories, ${seedTutors.length} tutors, ${seedCourses.length} courses, ${seedPaymentMethods.length} payment methods, 1 demo user (rubyjane@gmail.com / ${DEMO_PASSWORD}) with a paid order`)
} catch (error) {
  await connection.rollback().catch(() => {})
  console.error(`Database setup failed: ${error.code ?? ''} ${error.message}`)
  process.exitCode = 1
} finally {
  await connection.end()
}
