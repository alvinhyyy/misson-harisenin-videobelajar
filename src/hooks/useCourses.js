import useApiCollection from './useApiCollection.js'
import { courseService } from '../services/api/index.js'

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

function useCourses() {
  const { items, ...rest } = useApiCollection(courseService, { sort: newestFirst })
  return { courses: items, ...rest }
}

export default useCourses
