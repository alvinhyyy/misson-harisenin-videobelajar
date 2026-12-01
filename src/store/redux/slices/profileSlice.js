import { createSlice } from '@reduxjs/toolkit'
import { initialProfile } from '../../../data/seed.js'

const profileSlice = createSlice({
  name: 'profile',
  initialState: initialProfile,
  reducers: {
    profileUpdated: (state, action) => ({ ...state, ...action.payload }),
  },
})

export const { profileUpdated } = profileSlice.actions

export const selectProfile = (state) => state.profile

export default profileSlice.reducer
