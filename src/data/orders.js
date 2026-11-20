import { ADMIN_FEE } from './payments.js'

// Initial records for the `orders` API resource. `courseIndex` points into seedCourses.
export const seedOrders = [
  { invoice: 'HEL/VI/10062023', courseIndex: 0, status: 'paid', methodId: 'bca', createdAt: '2023-06-10T14:17:00' },
  { invoice: 'HEL/VI/11062023', courseIndex: 3, status: 'paid', methodId: 'bca', createdAt: '2023-06-11T09:30:00' },
  { invoice: 'HEL/VI/12062023', courseIndex: 1, status: 'paid', methodId: 'ovo', createdAt: '2023-06-12T19:05:00' },
  { invoice: 'HEL/VI/13062023', courseIndex: 5, status: 'failed', methodId: 'bca', createdAt: '2023-06-13T10:12:00' },
  { invoice: 'HEL/VI/14062023', courseIndex: 7, status: 'pending', methodId: 'mandiri', createdAt: '2023-06-14T08:45:00' },
]

export function buildOrder(course, { invoice, methodId, status = 'pending', createdAt, vaNumber }) {
  return {
    invoice,
    courseId: course.id,
    courseTitle: course.title,
    courseImage: course.image,
    price: course.price,
    adminFee: ADMIN_FEE,
    total: course.price + ADMIN_FEE,
    methodId,
    vaNumber,
    status,
    createdAt,
    paidAt: status === 'paid' ? createdAt : null,
  }
}
