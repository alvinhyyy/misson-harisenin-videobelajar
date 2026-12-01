import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { fetchCourses } from '../store/redux/slices/coursesSlice.js'
import { fetchOrders } from '../store/redux/slices/ordersSlice.js'

// Loads the API data into the Redux store once when the app starts
function useInitialData() {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(fetchCourses())
    dispatch(fetchOrders())
  }, [dispatch])
}

export default useInitialData
