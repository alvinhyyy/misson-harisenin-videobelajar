import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { v4 as uuidv4 } from 'uuid'
import { pool, withTransaction } from '../config/db.js'
import { BCRYPT_ROUNDS, jwtConfig } from '../config/auth.js'
import { sendVerificationEmail } from './mailService.js'
import { badRequest, conflict, forbidden, HttpError, unauthorized } from '../utils/httpError.js'

const LOGIN_FAILED = 'Email atau password salah.'
// Compared against when the email is unknown, so both failure cases take the same time
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', BCRYPT_ROUNDS)

function toUser(row) {
  return {
    id: row.id,
    fullname: row.full_name,
    username: row.username,
    email: row.email,
    role: row.role,
    avatar_url: row.avatar_url,
    email_verified: row.email_verified_at !== null,
    email_verified_at: row.email_verified_at,
    created_at: row.created_at,
  }
}

const USER_COLUMNS = 'id, full_name, username, email, role, avatar_url, email_verified_at, created_at'

/* INSERT: register a user with a bcrypt hash and a verification token, then email the token */
export async function register({ fullname, username, email, password }) {
  const [taken] = await pool.query('SELECT email, username FROM users WHERE email = ? OR username = ?', [email, username])
  const errors = []
  if (taken.some((row) => row.email === email)) errors.push({ field: 'email', message: 'email sudah terdaftar' })
  if (taken.some((row) => row.username === username)) errors.push({ field: 'username', message: 'username sudah dipakai' })
  if (errors.length) throw new HttpError(409, 'Email atau username sudah terdaftar.', errors)

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const verificationToken = uuidv4()

  // The INSERT is rolled back when the email cannot be sent, so the user can simply register again
  return withTransaction(async (db) => {
    let result
    try {
      ;[result] = await db.query(
        'INSERT INTO users (full_name, username, email, password_hash, verification_token) VALUES (?, ?, ?, ?, ?)',
        [fullname, username, email, passwordHash, verificationToken],
      )
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw conflict('Email atau username sudah terdaftar.')
      throw error
    }

    try {
      await sendVerificationEmail({ email, fullName: fullname, token: verificationToken })
    } catch (error) {
      console.error('[mail]', error.message)
      throw new HttpError(502, 'Email verifikasi gagal dikirim. Silakan coba daftar lagi.')
    }

    const [rows] = await db.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [result.insertId])
    return toUser(rows[0])
  })
}

/* SELECT by email + bcrypt.compare, then sign a JWT */
export async function login({ email, password }) {
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS}, password_hash, is_active FROM users WHERE email = ?`, [email])
  const user = rows[0]

  const passwordMatches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !user.password_hash || !passwordMatches) throw unauthorized(LOGIN_FAILED)
  if (!user.is_active) throw forbidden('Akun kamu dinonaktifkan. Hubungi admin.')
  if (user.email_verified_at === null) {
    throw forbidden('Email belum diverifikasi. Buka link verifikasi yang dikirim ke email kamu.')
  }

  const token = jwt.sign({ sub: String(user.id), username: user.username, role: user.role }, jwtConfig.secret, {
    expiresIn: jwtConfig.expiresIn,
    algorithm: jwtConfig.algorithm,
  })
  const { exp } = jwt.decode(token)
  return { token, token_type: 'Bearer', expires_at: new Date(exp * 1000).toISOString(), user: toUser(user) }
}

/* UPDATE: mark the email as verified when the token exists */
export async function verifyEmail(token) {
  if (typeof token !== 'string' || !/^[0-9a-f-]{36}$/i.test(token)) throw badRequest('Invalid Verification Token')

  const [result] = await pool.query(
    'UPDATE users SET email_verified_at = NOW(), verification_token = NULL WHERE verification_token = ?',
    [token.toLowerCase()],
  )
  if (result.affectedRows === 0) throw badRequest('Invalid Verification Token')
}

/* SELECT the logged-in user (used by GET /me) */
export async function findById(id) {
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ? AND is_active = TRUE`, [id])
  return rows[0] ? toUser(rows[0]) : null
}
