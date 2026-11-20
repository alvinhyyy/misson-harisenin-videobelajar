function CourseCardSkeleton() {
  return (
    <div className="course-card course-card-skeleton" aria-hidden="true">
      <span className="skeleton skeleton-image" />
      <span className="skeleton skeleton-title" />
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line skeleton-short" />
      <span className="skeleton skeleton-footer" />
    </div>
  )
}

export default CourseCardSkeleton
