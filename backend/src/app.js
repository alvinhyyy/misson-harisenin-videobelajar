import express from 'express'
import courseRoutes from './routes/courseRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js'
import { checkConnection } from './config/db.js'

const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

// Allow the Vite frontend (or any origin set in CORS_ORIGIN) to call the API from the browser
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN ?? '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Edu Course API',
    endpoints: ['GET /health', 'GET /category', 'GET /course', 'GET /course/:id', 'POST /course', 'PATCH /course/:id', 'PUT /course/:id', 'DELETE /course/:id'],
  })
})

app.get('/health', async (req, res) => {
  await checkConnection()
  res.json({ success: true, message: 'API dan database terhubung.' })
})

app.use('/course', courseRoutes)
app.use('/category', categoryRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
