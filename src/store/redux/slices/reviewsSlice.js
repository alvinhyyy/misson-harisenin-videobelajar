import { createSelector, createSlice, nanoid } from '@reduxjs/toolkit'
import { initialReviews } from '../../../data/seed.js'

const reviewsSlice = createSlice({
  name: 'reviews',
  initialState: initialReviews,
  reducers: {
    reviewAdded: {
      reducer: (state, action) => {
        state.unshift(action.payload)
      },
      prepare: ({ courseId, rating, text, author }) => ({
        payload: {
          id: nanoid(),
          courseId,
          name: author.name,
          batch: 'Siswa videobelajar',
          avatar: author.avatar,
          rating,
          text,
        },
      }),
    },
  },
})

export const { reviewAdded } = reviewsSlice.actions

const selectReviews = (state) => state.reviews

// Reviews written for a course plus the general ones (courseId null)
export const selectCourseReviews = createSelector(
  [selectReviews, (_state, courseId) => courseId],
  (reviews, courseId) => reviews.filter((review) => review.courseId === courseId || review.courseId === null),
)

export default reviewsSlice.reducer
