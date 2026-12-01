import { useSelector } from 'react-redux'
import StatusView from '../ui/StatusView.jsx'
import CourseCard from './CourseCard.jsx'
import CourseCardSkeleton from './CourseCardSkeleton.jsx'
import { selectCourses } from '../../store/redux/slices/coursesSlice.js'
import useDataStatus from '../../hooks/useDataStatus.js'

const SKELETON_COUNT = 6

// Reads the courses from the Redux store (filled by fetchCourses) and renders them as cards
function CourseListView({ category, allCategory, onEdit, onDelete }) {
  const courses = useSelector(selectCourses)
  const status = useDataStatus()

  if (status.loading) {
    return (
      <div className="course-grid" aria-busy="true" aria-label="Memuat kelas">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <CourseCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (status.error) return <StatusView error={status.error} onRetry={status.onRetry} />

  const visibleCourses = category === allCategory ? courses : courses.filter((course) => course.category === category)

  if (!visibleCourses.length) {
    return <p className="empty-state">Belum ada kelas di kategori ini. Yuk tambahkan kelas baru!</p>
  }

  return (
    <div className="course-grid">
      {visibleCourses.map((course) => (
        <CourseCard key={course.id} course={course} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  )
}

export default CourseListView
