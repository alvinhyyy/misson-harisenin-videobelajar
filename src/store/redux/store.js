import { configureStore } from '@reduxjs/toolkit'
import coursesReducer from './slices/coursesSlice.js'
import ordersReducer from './slices/ordersSlice.js'
import profileReducer from './slices/profileSlice.js'
import learningReducer from './slices/learningSlice.js'
import reviewsReducer from './slices/reviewsSlice.js'
import { loadPersistedState, savePersistedState } from './persist.js'

export const store = configureStore({
  reducer: {
    courses: coursesReducer,
    orders: ordersReducer,
    profile: profileReducer,
    learning: learningReducer,
    reviews: reviewsReducer,
  },
  preloadedState: loadPersistedState(),
})

let previous = store.getState()
store.subscribe(() => {
  const state = store.getState()
  if (state.profile !== previous.profile || state.learning !== previous.learning || state.reviews !== previous.reviews) {
    savePersistedState(state)
  }
  previous = state
})
