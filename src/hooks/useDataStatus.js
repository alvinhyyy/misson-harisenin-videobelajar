import { useAppStore } from '../store/useAppStore.js'

// Combined loading/error state of the API resources a page depends on
function useDataStatus({ courses = true, orders = false } = {}) {
  const store = useAppStore()
  const loading = (courses && store.coursesLoading) || (orders && store.ordersLoading)
  const error = (courses && store.coursesError) || (orders && store.ordersError) || null

  const retry = () => {
    if (courses && store.coursesError) store.reloadCourses()
    if (orders && store.ordersError) store.reloadOrders()
  }

  return { loading, error, onRetry: retry, ready: !loading && !error }
}

export default useDataStatus
