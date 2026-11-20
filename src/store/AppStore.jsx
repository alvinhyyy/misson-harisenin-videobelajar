import { AppStoreContext } from './AppStoreContext.js'
import usePersistentState from '../hooks/usePersistentState.js'
import useCourses from '../hooks/useCourses.js'
import useOrders from '../hooks/useOrders.js'
import { initialProfile, initialProgress, initialReviews } from '../data/seed.js'
import { findPaymentMethod } from '../data/payments.js'
import { buildOrder } from '../data/orders.js'
import { createId } from '../utils/format.js'

// Courses and orders come from the REST API (see src/services/api).
// Profile, learning progress, quiz results and reviews stay in the browser.
export function AppStoreProvider({ children }) {
  const coursesApi = useCourses()
  const ordersApi = useOrders()
  const [profile, setProfile] = usePersistentState('profile', initialProfile)
  const [progress, setProgress] = usePersistentState('progress', initialProgress)
  const [quizResults, setQuizResults] = usePersistentState('quizResults', {})
  const [reviews, setReviews] = usePersistentState('reviews', initialReviews)

  const { courses } = coursesApi
  const { orders } = ordersApi

  /* Courses (API) */
  const getCourse = (id) => courses.find((course) => course.id === id)

  const addCourse = (data) => coursesApi.create({ ...data, createdAt: new Date().toISOString() })

  const updateCourse = (id, changes) => {
    const course = getCourse(id)
    return coursesApi.update(id, { ...course, ...changes })
  }

  const deleteCourse = (id) => coursesApi.remove(id)

  /* Orders (API) */
  const getOrder = (id) => orders.find((order) => order.id === id)

  const vaNumberFor = (methodId) => `${findPaymentMethod(methodId).prefix} ${profile.phone}`

  const createOrder = (courseId, methodId) => {
    const createdAt = new Date().toISOString()
    return ordersApi.create(
      buildOrder(getCourse(courseId), {
        invoice: `HEL/VI/${String(Date.now()).slice(-8)}`,
        methodId,
        vaNumber: vaNumberFor(methodId),
        createdAt,
      }),
    )
  }

  const updateOrderMethod = (id, methodId) =>
    ordersApi.update(id, { ...getOrder(id), methodId, vaNumber: vaNumberFor(methodId) })

  const payOrder = (id) => ordersApi.update(id, { ...getOrder(id), status: 'paid', paidAt: new Date().toISOString() })

  const deleteOrder = (id) => ordersApi.remove(id)

  /* Enrollments: every course with a paid order */
  const enrollments = orders
    .filter((order) => order.status === 'paid')
    .filter((order, index, list) => list.findIndex((item) => item.courseId === order.courseId) === index)
    .map((order) => ({
      courseId: order.courseId,
      completedLessons: progress[order.courseId] ?? [],
      enrolledAt: order.paidAt ?? order.createdAt,
    }))

  const getEnrollment = (courseId) => enrollments.find((item) => item.courseId === courseId)

  const completeLesson = (courseId, lessonId) => {
    setProgress((current) => {
      const done = current[courseId] ?? []
      return done.includes(lessonId) ? current : { ...current, [courseId]: [...done, lessonId] }
    })
  }

  /* Quiz results (local) */
  const getQuizResult = (courseId, lessonId) => quizResults[`${courseId}:${lessonId}`]

  const saveQuizResult = (courseId, lessonId, result) => {
    setQuizResults((current) => ({ ...current, [`${courseId}:${lessonId}`]: result }))
  }

  const resetQuizResult = (courseId, lessonId) => {
    setQuizResults((current) => {
      const next = { ...current }
      delete next[`${courseId}:${lessonId}`]
      return next
    })
  }

  /* Profile & reviews (local) */
  const updateProfile = (changes) => {
    setProfile((current) => ({ ...current, ...changes }))
  }

  const getCourseReviews = (courseId) =>
    reviews.filter((review) => review.courseId === courseId || review.courseId === null)

  const addReview = (courseId, { rating, text }) => {
    const review = {
      id: createId(),
      courseId,
      name: profile.name,
      batch: 'Siswa videobelajar',
      avatar: profile.avatar,
      rating,
      text,
    }
    setReviews((current) => [review, ...current])
  }

  const value = {
    courses,
    coursesLoading: coursesApi.loading,
    coursesError: coursesApi.error,
    reloadCourses: coursesApi.reload,
    getCourse,
    addCourse,
    updateCourse,
    deleteCourse,
    orders,
    ordersLoading: ordersApi.loading,
    ordersError: ordersApi.error,
    reloadOrders: ordersApi.reload,
    getOrder,
    createOrder,
    updateOrderMethod,
    payOrder,
    deleteOrder,
    enrollments,
    getEnrollment,
    completeLesson,
    getQuizResult,
    saveQuizResult,
    resetQuizResult,
    profile,
    updateProfile,
    getCourseReviews,
    addReview,
  }

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}
