import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { courseService } from '../../../services/api/index.js'

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

const initialState = {
  items: [],
  status: 'idle',
  error: null,
}

/* Thunks: each one calls services/api, the reducers below store the result */

export const fetchCourses = createAsyncThunk('courses/fetchAll', () => courseService.getAll())

export const createCourse = createAsyncThunk('courses/create', (data) =>
  courseService.create({ ...data, createdAt: new Date().toISOString() }),
)

export const updateCourse = createAsyncThunk('courses/update', ({ id, changes }, { getState }) => {
  const current = selectCourseById(getState(), id)
  return courseService.update(id, { ...current, ...changes })
})

export const deleteCourse = createAsyncThunk('courses/delete', async (id) => {
  await courseService.remove(id)
  return id
})

const coursesSlice = createSlice({
  name: 'courses',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = [...action.payload].sort(newestFirst)
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message
      })
      .addCase(createCourse.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(updateCourse.fulfilled, (state, action) => {
        const index = state.items.findIndex((course) => course.id === action.payload.id)
        if (index !== -1) state.items[index] = action.payload
      })
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.items = state.items.filter((course) => course.id !== action.payload)
      })
  },
})

export const selectCourses = (state) => state.courses.items
export const selectCoursesStatus = (state) => state.courses.status
export const selectCoursesError = (state) => state.courses.error
export const selectCourseById = (state, id) => state.courses.items.find((course) => course.id === id)

export default coursesSlice.reducer
