import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { orderService } from '../../../services/api/index.js'
import { buildOrder } from '../../../data/orders.js'
import { findPaymentMethod } from '../../../data/payments.js'
import { selectCourseById } from './coursesSlice.js'

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

const initialState = {
  items: [],
  status: 'idle',
  error: null,
}

const vaNumberFor = (methodId, phone) => `${findPaymentMethod(methodId).prefix} ${phone}`

/* Thunks: each one calls services/api, the reducers below store the result */

export const fetchOrders = createAsyncThunk('orders/fetchAll', () => orderService.getAll())

export const createOrder = createAsyncThunk('orders/create', ({ courseId, methodId }, { getState }) => {
  const state = getState()
  return orderService.create(
    buildOrder(selectCourseById(state, courseId), {
      invoice: `HEL/VI/${String(Date.now()).slice(-8)}`,
      methodId,
      vaNumber: vaNumberFor(methodId, state.profile.phone),
      createdAt: new Date().toISOString(),
    }),
  )
})

export const changeOrderMethod = createAsyncThunk('orders/changeMethod', ({ id, methodId }, { getState }) => {
  const state = getState()
  const order = selectOrderById(state, id)
  return orderService.update(id, { ...order, methodId, vaNumber: vaNumberFor(methodId, state.profile.phone) })
})

export const payOrder = createAsyncThunk('orders/pay', (id, { getState }) => {
  const order = selectOrderById(getState(), id)
  return orderService.update(id, { ...order, status: 'paid', paidAt: new Date().toISOString() })
})

export const deleteOrder = createAsyncThunk('orders/delete', async (id) => {
  await orderService.remove(id)
  return id
})

const replaceOrder = (state, action) => {
  const index = state.items.findIndex((order) => order.id === action.payload.id)
  if (index !== -1) state.items[index] = action.payload
}

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = [...action.payload].sort(newestFirst)
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(changeOrderMethod.fulfilled, replaceOrder)
      .addCase(payOrder.fulfilled, replaceOrder)
      .addCase(deleteOrder.fulfilled, (state, action) => {
        state.items = state.items.filter((order) => order.id !== action.payload)
      })
  },
})

export const selectOrders = (state) => state.orders.items
export const selectOrdersStatus = (state) => state.orders.status
export const selectOrdersError = (state) => state.orders.error
export const selectOrderById = (state, id) => state.orders.items.find((order) => order.id === id)

export default ordersSlice.reducer
