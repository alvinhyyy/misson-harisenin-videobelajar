import mysql from 'mysql2/promise'

const required = ['DB_HOST', 'DB_USER', 'DB_NAME']
const missing = required.filter((key) => process.env[key] === undefined)
if (missing.length) {
  throw new Error(`Missing database config: ${missing.join(', ')}. Copy .env.example to .env and fill it in.`)
}

export const dbConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME,
}

// One shared connection pool for the whole app
export const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_SIZE ?? 10),
  dateStrings: false,
  timezone: 'Z',
  decimalNumbers: true,
})

export async function checkConnection() {
  const connection = await pool.getConnection()
  try {
    await connection.ping()
  } finally {
    connection.release()
  }
}

// Runs callback inside a transaction and commits only if every query succeeds
export async function withTransaction(callback) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const result = await callback(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
