import { useState } from 'react'
import Tabs from '../ui/Tabs.jsx'
import Button from '../ui/Button.jsx'
import Icon from '../ui/Icon.jsx'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'
import CourseListView from './CourseListView.jsx'
import CourseFormModal from './CourseFormModal.jsx'
import useDataStatus from '../../hooks/useDataStatus.js'

function CourseSection({ title, subtitle, categories, allCategory, onAdd, onUpdate, onDelete }) {
  const [activeCategory, setActiveCategory] = useState(allCategory)
  const [form, setForm] = useState({ open: false, course: null })
  const [courseToDelete, setCourseToDelete] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const status = useDataStatus()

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

  return (
    <section id="courses" className="course-section" aria-labelledby="courses-title">
      <div className="course-heading course-heading-row">
        <div>
          <h2 id="courses-title" className="heading-3">{title}</h2>
          <p className="body-medium-regular">{subtitle}</p>
        </div>
        <Button
          className="add-course-button"
          disabled={!status.ready}
          onClick={() => setForm({ open: true, course: null })}
        >
          <Icon name="plus" size={18} /> Tambah Kelas
        </Button>
      </div>

      <Tabs tabs={categories} active={activeCategory} onChange={setActiveCategory} label="Kategori kelas" />

      <CourseListView
        category={activeCategory}
        allCategory={allCategory}
        onEdit={(course) => setForm({ open: true, course })}
        onDelete={setCourseToDelete}
      />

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
