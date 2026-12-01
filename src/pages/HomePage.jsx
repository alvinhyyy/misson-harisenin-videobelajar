import { useDispatch } from 'react-redux'
import MainLayout from '../components/layout/MainLayout.jsx'
import HeroBanner from '../components/home/HeroBanner.jsx'
import CourseSection from '../components/home/CourseSection.jsx'
import NewsletterBanner from '../components/home/NewsletterBanner.jsx'
import Toast from '../components/ui/Toast.jsx'
import { ALL_CATEGORY, categories } from '../data/courses.js'
import { createCourse, deleteCourse, updateCourse } from '../store/redux/slices/coursesSlice.js'
import usePageTitle from '../hooks/usePageTitle.js'
import useToast from '../hooks/useToast.js'

function HomePage() {
  usePageTitle('Beranda')
  const dispatch = useDispatch()
  const toast = useToast()

  // Dispatches a thunk (which calls services/api) and returns true on success,
  // so the form or dialog knows whether to close
  const run = async (thunkAction, successMessage) => {
    try {
      await dispatch(thunkAction).unwrap()
      toast.show(successMessage)
      return true
    } catch (error) {
      toast.show(error.message)
      return false
    }
  }

  const handleAdd = (data) => run(createCourse(data), 'Kelas baru berhasil ditambahkan')

  const handleUpdate = (id, changes) => run(updateCourse({ id, changes }), 'Perubahan kelas berhasil disimpan')

  const handleDelete = (course) => run(deleteCourse(course.id), `"${course.title}" telah dihapus`)

  return (
    <MainLayout>
      <main className="home-container">
        <HeroBanner
          title="Revolusi Pembelajaran: Temukan Ilmu Baru melalui Platform Video Interaktif!"
          description="Temukan ilmu baru yang menarik dan mendalam melalui koleksi video pembelajaran berkualitas tinggi. Tidak hanya itu, Anda juga dapat berpartisipasi dalam latihan interaktif yang akan meningkatkan pemahaman Anda."
          ctaLabel="Temukan Video Course untuk Dipelajari!"
          ctaTo="/kelas"
        />

        <CourseSection
          title="Koleksi Video Pembelajaran Unggulan"
          subtitle="Jelajahi Dunia Pengetahuan Melalui Pilihan Kami!"
          categories={categories}
          allCategory={ALL_CATEGORY}
          onAdd={handleAdd}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />

        <NewsletterBanner
          label="NEWSLETTER"
          title="Mau Belajar Lebih Banyak?"
          description="Daftarkan dirimu untuk mendapatkan informasi terbaru dan penawaran spesial dari program-program terbaik videobelajar."
        />
      </main>
      <Toast message={toast.message} onClose={toast.clear} />
    </MainLayout>
  )
}

export default HomePage
