import { useState } from 'react'
import Tabs from '../ui/Tabs.jsx'
import Button from '../ui/Button.jsx'
import Icon from '../ui/Icon.jsx'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'
import StatusView from '../ui/StatusView.jsx'
import CourseCard from './CourseCard.jsx'
import CourseCardSkeleton from './CourseCardSkeleton.jsx'
import CourseFormModal from './CourseFormModal.jsx'

const SKELETON_COUNT = 6

function CourseSection({
  title,
  subtitle,
  categories,
  courses,
  allCategory,
  loading,
  error,
  onRetry,
  onAdd,
  onUpdate,
  onDelete,
}) {
  const [activeCategory, setActiveCategory] = useState(allCategory)
  const [form, setForm] = useState({ open: false, course: null })
  const [courseToDelete, setCourseToDelete] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const visibleCourses = activeCategory === allCategory
    ? courses
    : courses.filter((course) => course.category === activeCategory)

  const closeForm = () => setForm({ open: false, course: null })

  const handleSubmit = async (data) => {
    setSubmitting(true)
    const ok = form.course ? await onUpdate(form.course.id, data) : await onAdd(data)
    setSubmitting(false)
    if (ok) closeForm()
  }

  const confirmDelete = async () => {
    setSubmitting(true)
    const ok = await onDelete(courseToDelete)
    setSubmitting(false)
    if (ok) setCourseToDelete(null)
  }

  const renderContent = () => {
    if (loading) {
      return (
        <div className="course-grid" aria-busy="true" aria-label="Memuat kelas">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <CourseCardSkeleton key={index} />
          ))}
        </div>
      )
    }

    if (error) return <StatusView error={error} onRetry={onRetry} />

    if (!visibleCourses.length) {
      return <p className="empty-state">Belum ada kelas di kategori ini. Yuk tambahkan kelas baru!</p>
    }

    return (
      <div className="course-grid">
        {visibleCourses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            onEdit={(item) => setForm({ open: true, course: item })}
            onDelete={setCourseToDelete}
          />
        ))}
      </div>
    )
  }

  return (
    <section id="courses" className="course-section" aria-labelledby="courses-title">
      <div className="course-heading course-heading-row">
        <div>
          <h2 id="courses-title" className="heading-3">{title}</h2>
          <p className="body-medium-regular">{subtitle}</p>
        </div>
        <Button
          className="add-course-button"
          disabled={loading || Boolean(error)}
          onClick={() => setForm({ open: true, course: null })}
        >
          <Icon name="plus" size={18} /> Tambah Kelas
        </Button>
      </div>

      <Tabs tabs={categories} active={activeCategory} onChange={setActiveCategory} label="Kategori kelas" />

      {renderContent()}

      {form.open && (
        <CourseFormModal
          key={form.course?.id ?? 'new'}
          open
          course={form.course}
          submitting={submitting}
          onClose={closeForm}
          onSubmit={handleSubmit}
        />
      )}

      <ConfirmDialog
        open={Boolean(courseToDelete)}
        title="Hapus Kelas"
        message={`Yakin ingin menghapus "${courseToDelete?.title}"? Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel={submitting ? 'Menghapus...' : 'Hapus'}
        variant="danger"
        loading={submitting}
        onConfirm={confirmDelete}
        onCancel={() => !submitting && setCourseToDelete(null)}
      />
    </section>
  )
}

export default CourseSection
