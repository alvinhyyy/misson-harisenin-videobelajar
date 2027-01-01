import jwt from 'jsonwebtoken'
import { jwtConfig } from '../config/auth.js'
import { unauthorized } from '../utils/httpError.js'

// Checks "Authorization: Bearer <token>" and only lets the request reach the controller when the token is valid
export function verifyToken(req, res, next) {
  const header = req.headers.authorization
  if (!header) {
    return next(unauthorized('Autentikasi gagal: token tidak ditemukan. Kirim header Authorization: Bearer <token>.'))
  }

  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) {
    return next(unauthorized('Autentikasi gagal: format header harus Authorization: Bearer <token>.'))
  }

  try {
    const payload = jwt.verify(token, jwtConfig.secret, { algorithms: [jwtConfig.algorithm] })
    req.user = { id: Number(payload.sub), username: payload.username, role: payload.role }
    return next()
  } catch (error) {
    const reason = error.name === 'TokenExpiredError' ? 'token sudah kedaluwarsa, silakan login lagi' : 'token tidak valid'
    return next(unauthorized(`Autentikasi gagal: ${reason}.`))
  }
}
