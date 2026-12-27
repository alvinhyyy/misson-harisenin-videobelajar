import app from './app.js'
import { checkConnection, dbConfig, pool } from './config/db.js'

const port = Number(process.env.PORT ?? 3000)

try {
  await checkConnection()
  console.log(`[db] connected to mysql://${dbConfig.user}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`)
} catch (error) {
  console.error(`[db] cannot connect (${error.code ?? error.message}). Check .env and make sure MySQL is running.`)
  process.exit(1)
}

const server = app.listen(port, () => {
  console.log(`[api] Edu Course API listening on http://localhost:${port}`)
})

const shutdown = () => {
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
