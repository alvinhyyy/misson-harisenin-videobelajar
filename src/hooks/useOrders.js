import useApiCollection from './useApiCollection.js'
import { orderService } from '../services/api/index.js'

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

function useOrders() {
  const { items, ...rest } = useApiCollection(orderService, { sort: newestFirst })
  return { orders: items, ...rest }
}

export default useOrders
