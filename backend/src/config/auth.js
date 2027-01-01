// JWT settings shared by the login service (jwt.sign) and the auth middleware (jwt.verify)
const secret = process.env.JWT_SECRET
if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET is missing or shorter than 32 characters. Copy .env.example to .env and set a long random string.')
}

export const jwtConfig = {
  secret,
  expiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  algorithm: 'HS256',
}

export const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS ?? 10)

// Public base URL of this API, used to build the link in the verification email
export const APP_URL = (process.env.APP_URL ?? `http://localhost:${process.env.PORT ?? 3000}`).replace(/\/+$/, '')
