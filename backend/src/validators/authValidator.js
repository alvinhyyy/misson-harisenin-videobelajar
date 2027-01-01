import { badRequest } from '../utils/httpError.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_PATTERN = /^[a-zA-Z0-9_.]{3,30}$/

function requireObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Body request harus berupa objek JSON.')
  }
}

const isString = (value) => typeof value === 'string'

// POST /register { fullname, username, email, password }
export function validateRegister(body) {
  requireObject(body)
  const errors = []
  const fullname = isString(body.fullname) ? body.fullname.trim().replace(/\s+/g, ' ') : ''
  const username = isString(body.username) ? body.username.trim().toLowerCase() : ''
  const email = isString(body.email) ? body.email.trim().toLowerCase() : ''
  const password = isString(body.password) ? body.password : ''

  if (fullname.length < 2 || fullname.length > 100) errors.push({ field: 'fullname', message: 'wajib diisi, 2-100 karakter' })
  if (!USERNAME_PATTERN.test(username)) errors.push({ field: 'username', message: 'wajib diisi, 3-30 karakter: huruf, angka, titik atau garis bawah' })
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.push({ field: 'email', message: 'wajib diisi dengan format email yang valid' })
  // bcrypt only uses the first 72 bytes of a password
  if (password.length < 8 || Buffer.byteLength(password) > 72) errors.push({ field: 'password', message: 'wajib diisi, minimal 8 karakter (maks. 72 byte)' })
  else if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) errors.push({ field: 'password', message: 'harus mengandung huruf dan angka' })

  if (errors.length) throw badRequest('Validasi gagal.', errors)
  return { fullname, username, email, password }
}

// POST /login { email, password }
export function validateLogin(body) {
  requireObject(body)
  const email = isString(body.email) ? body.email.trim().toLowerCase() : ''
  const password = isString(body.password) ? body.password : ''
  const errors = []
  if (!email) errors.push({ field: 'email', message: 'wajib diisi' })
  if (!password) errors.push({ field: 'password', message: 'wajib diisi' })
  if (errors.length) throw badRequest('Validasi gagal.', errors)
  return { email, password }
}
