import express from 'express'
import courseRoutes from './routes/courseRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import authRoutes from './routes/authRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import { UPLOAD_DIR } from './services/uploadService.js'
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js'
import { checkConnection } from './config/db.js'

const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

// Allow the Vite frontend (or any origin set in CORS_ORIGIN) to call the API from the browser
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN ?? '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Edu Course API',
    endpoints: [
      'GET /health',
      'POST /register',
      'POST /login',
      'GET /verify-email?token=',
      'GET /me (token)',
      'GET /category',
      'GET /course (token)',
      'GET /course/:id (token)',
      'POST /course (token)',
      'PATCH /course/:id (token)',
      'PUT /course/:id (token)',
      'DELETE /course/:id (token)',
      'POST /upload (token, form-data file)',
    ],
  })
})

app.get('/health', async (req, res) => {
  await checkConnection()
  res.json({ success: true, message: 'API dan database terhubung.' })
})

app.use('/', authRoutes)
app.use('/course', courseRoutes)
app.use('/upload', uploadRoutes)
// Uploaded images are served as static files; nosniff stops browsers from guessing another content type
app.use('/uploads', express.static(UPLOAD_DIR, { index: false, dotfiles: 'ignore', setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }))
app.use('/category', categoryRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
