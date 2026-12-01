import { useDispatch, useSelector } from 'react-redux'
import { fetchCourses, selectCoursesError, selectCoursesStatus } from '../store/redux/slices/coursesSlice.js'
import { fetchOrders, selectOrdersError, selectOrdersStatus } from '../store/redux/slices/ordersSlice.js'

const isLoading = (status) => status === 'idle' || status === 'loading'

// Combined loading/error state of the API resources a page depends on
function useDataStatus({ courses = true, orders = false } = {}) {
  const dispatch = useDispatch()
  const coursesStatus = useSelector(selectCoursesStatus)
  const ordersStatus = useSelector(selectOrdersStatus)
  const coursesError = useSelector(selectCoursesError)
  const ordersError = useSelector(selectOrdersError)

  const loading = (courses && isLoading(coursesStatus)) || (orders && isLoading(ordersStatus))
  const message = (courses && coursesError) || (orders && ordersError) || null

  const retry = () => {
    if (courses && coursesError) dispatch(fetchCourses())
    if (orders && ordersError) dispatch(fetchOrders())
  }

  return {
    loading,
    error: message ? { message } : null,
    onRetry: retry,
    ready: !loading && !message,
  }
}

export default useDataStatus
