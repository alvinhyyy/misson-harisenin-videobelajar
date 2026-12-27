// Sample rows built from the same course data the frontend uses (src/data/courses.js)
import { courseCategories, seedCourses as frontendCourses } from '../../src/data/courses.js'
import { paymentMethods } from '../../src/data/payments.js'

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/&/g, 'dan')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const seedCategories = [...courseCategories, 'Digital & Teknologi'].map((name) => ({ name, slug: slugify(name) }))

const categoryId = (name) => seedCategories.findIndex((category) => category.name === name) + 1

export const seedTutors = []
const tutorIdFor = (instructor) => {
  const key = `${instructor.name}|${instructor.role}`
  let index = seedTutors.findIndex((tutor) => `${tutor.full_name}|${tutor.job_title}` === key)
  if (index === -1) {
    seedTutors.push({ full_name: instructor.name, job_title: instructor.role, company: instructor.company, avatar_url: instructor.avatar })
    index = seedTutors.length - 1
  }
  return index + 1
}

export const seedCourses = frontendCourses.map((course, index) => ({
  id: index + 1,
  category_id: categoryId(course.category),
  tutor_id: tutorIdFor(course.instructor),
  title: course.title,
  slug: slugify(course.title),
  short_description: course.description,
  description: `${course.description} Kelas ${course.title} dibimbing oleh ${course.instructor.name} (${course.instructor.role} di ${course.instructor.company}).`,
  thumbnail_url: course.image,
  price: course.price,
  original_price: course.originalPrice,
  total_duration_minutes: course.durationHours * 60,
  rating_avg: course.rating,
  rating_count: course.reviews,
  created_at: new Date(course.createdAt),
}))

export const seedPaymentMethods = paymentMethods.map((method, index) => ({
  code: method.id,
  name: method.name,
  type: { bank: 'bank_transfer', ewallet: 'e_wallet', card: 'card' }[method.groupId],
  va_prefix: method.prefix,
  sort_order: index + 1,
}))
