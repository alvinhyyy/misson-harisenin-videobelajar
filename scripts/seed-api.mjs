// Resets the MockAPI resources and fills them with the sample data.
// Usage: npm run seed:api   (reads VITE_API_BASE_URL from .env)
import { seedCourses } from '../src/data/courses.js'
import { buildOrder, seedOrders } from '../src/data/orders.js'
import { findPaymentMethod } from '../src/data/payments.js'

try {
  process.loadEnvFile()
} catch {
  // no .env file: fall back to the shell environment
}

const baseURL = process.env.VITE_API_BASE_URL
if (!baseURL) {
  console.error('VITE_API_BASE_URL is not set. Copy .env.example to .env first.')
  process.exit(1)
}

const SAMPLE_PHONE = '81234567890'

async function request(method, path, body) {
  const response = await fetch(`${baseURL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 404 && method === 'GET') return []
  if (!response.ok) throw new Error(`${method} ${path} failed with ${response.status}`)
  return response.json()
}

async function clear(resource) {
  const items = await request('GET', `/${resource}`)
  for (const item of items) await request('DELETE', `/${resource}/${item.id}`)
  console.log(`Cleared ${items.length} ${resource}`)
}

await clear('orders')
await clear('courses')

const courses = []
for (const course of seedCourses) courses.push(await request('POST', '/courses', course))
console.log(`Created ${courses.length} courses (ids ${courses.map((course) => course.id).join(', ')})`)

for (const seed of seedOrders) {
  const order = buildOrder(courses[seed.courseIndex], {
    ...seed,
    vaNumber: `${findPaymentMethod(seed.methodId).prefix} ${SAMPLE_PHONE}`,
  })
  const created = await request('POST', '/orders', order)
  console.log(`Created order ${created.id} (${created.invoice}, ${created.status})`)
}
