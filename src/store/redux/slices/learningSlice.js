import { createSelector, createSlice } from '@reduxjs/toolkit'
import { initialProgress } from '../../../data/seed.js'
import { selectOrders } from './ordersSlice.js'

// Learning progress and quiz results are kept per browser (not part of the API)
const initialState = {
  progress: initialProgress,
  quizResults: {},
}

const quizKey = (courseId, lessonId) => `${courseId}:${lessonId}`

const learningSlice = createSlice({
  name: 'learning',
  initialState,
  reducers: {
    lessonCompleted: (state, action) => {
      const { courseId, lessonId } = action.payload
      const done = state.progress[courseId] ?? []
      if (!done.includes(lessonId)) state.progress[courseId] = [...done, lessonId]
    },
    quizResultSaved: (state, action) => {
      const { courseId, lessonId, result } = action.payload
      state.quizResults[quizKey(courseId, lessonId)] = result
    },
    quizResultReset: (state, action) => {
      const { courseId, lessonId } = action.payload
      delete state.quizResults[quizKey(courseId, lessonId)]
    },
  },
})

export const { lessonCompleted, quizResultSaved, quizResultReset } = learningSlice.actions

const selectProgress = (state) => state.learning.progress

export const selectQuizResult = (state, courseId, lessonId) => state.learning.quizResults[quizKey(courseId, lessonId)]

// A course is purchased when it has a paid order in the API
export const selectEnrollments = createSelector([selectOrders, selectProgress], (orders, progress) =>
  orders
    .filter((order) => order.status === 'paid')
    .filter((order, index, list) => list.findIndex((item) => item.courseId === order.courseId) === index)
    .map((order) => ({
      courseId: order.courseId,
      completedLessons: progress[order.courseId] ?? [],
      enrolledAt: order.paidAt ?? order.createdAt,
    })),
)

export const selectEnrollment = (state, courseId) =>
  selectEnrollments(state).find((enrollment) => enrollment.courseId === courseId)

export default learningSlice.reducer
