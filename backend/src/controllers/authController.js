import * as authService from '../services/authService.js'
import { validateLogin, validateRegister } from '../validators/authValidator.js'
import { notFound } from '../utils/httpError.js'

// POST /register
export async function register(req, res) {
  const user = await authService.register(validateRegister(req.body))
  res.status(201).json({
    success: true,
    message: 'Registrasi berhasil. Cek email kamu untuk verifikasi akun sebelum login.',
    data: user,
  })
}

// POST /login
export async function login(req, res) {
  const result = await authService.login(validateLogin(req.body))
  res.json({ success: true, message: 'Login berhasil.', data: result })
}

// GET /verify-email?token=...
export async function verifyEmail(req, res) {
  await authService.verifyEmail(req.query.token)
  res.json({ success: true, message: 'Email Verified Successfully' })
}

// GET /me (needs a token)
export async function me(req, res) {
  const user = await authService.findById(req.user.id)
  if (!user) throw notFound('User tidak ditemukan.')
  res.json({ success: true, message: 'Data user yang sedang login.', data: user })
}
