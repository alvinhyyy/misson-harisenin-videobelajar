import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import LearningHeader from '../components/learning/LearningHeader.jsx'
import ModuleSidebar from '../components/learning/ModuleSidebar.jsx'
import LessonNav from '../components/learning/LessonNav.jsx'
import VideoLesson from '../components/learning/VideoLesson.jsx'
import SummaryLesson from '../components/learning/SummaryLesson.jsx'
import QuizLesson from '../components/learning/QuizLesson.jsx'
import ReviewModal from '../components/learning/ReviewModal.jsx'
import Toast from '../components/ui/Toast.jsx'
import { lessons, modules, QUIZ_RULES } from '../data/curriculum.js'
import { useDispatch, useSelector } from 'react-redux'
import { selectCourseById } from '../store/redux/slices/coursesSlice.js'
import { lessonCompleted, quizResultReset, quizResultSaved, selectEnrollment, selectQuizResult } from '../store/redux/slices/learningSlice.js'
import { selectProfile } from '../store/redux/slices/profileSlice.js'
import { reviewAdded } from '../store/redux/slices/reviewsSlice.js'
import StatusView from '../components/ui/StatusView.jsx'
import useDataStatus from '../hooks/useDataStatus.js'
import usePageTitle from '../hooks/usePageTitle.js'
import useToast from '../hooks/useToast.js'

function LearningPage() {
  const { courseId, lessonId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const profile = useSelector(selectProfile)
  const status = useDataStatus({ orders: true })
  const [reviewOpen, setReviewOpen] = useState(false)
  const toast = useToast()

  const course = useSelector((state) => selectCourseById(state, courseId))
  const enrollment = useSelector((state) => selectEnrollment(state, courseId))
  const completedLessons = enrollment?.completedLessons ?? []
  const fallbackLesson = lessons.find((item) => !completedLessons.includes(item.id)) ?? lessons[0]
  const lesson = lessons.find((item) => item.id === lessonId) ?? fallbackLesson
  const savedQuizResult = useSelector((state) => selectQuizResult(state, courseId, lesson.id))
  usePageTitle(lesson.title)

  if (!status.ready) {
    return (
      <main className="home-container page-status"><StatusView {...status} label="Menyiapkan kelas..." /></main>
    )
  }
  if (!course) return <Navigate to="/kelas" replace />
  if (!enrollment) return <Navigate to={`/kelas/${courseId}`} replace />

  const index = lessons.indexOf(lesson)
  const prev = lessons[index - 1]
  const next = lessons[index + 1]
  const completedCount = lessons.filter((item) => completedLessons.includes(item.id)).length
  const courseDone = completedCount === lessons.length

  const goTo = (target) => target && navigate(`/belajar/${courseId}/${target.id}`)
  const complete = () => dispatch(lessonCompleted({ courseId, lessonId: lesson.id }))

  const handleNext = () => {
    if (lesson.type === 'video' || lesson.type === 'summary') complete()
    goTo(next)
  }

  const handleQuizSubmit = (result) => {
    dispatch(quizResultSaved({ courseId, lessonId: lesson.id, result }))
    const { passingScore } = QUIZ_RULES[lesson.id === 'pretest' ? 'pretest' : 'quiz']
    if (passingScore === null || result.score >= passingScore) complete()
  }

  const handleReview = (review) => {
    dispatch(reviewAdded({ courseId, ...review, author: profile }))
    setReviewOpen(false)
    toast.show('Terima kasih! Review kamu sudah tersimpan')
  }

  const renderLesson = () => {
    if (lesson.type === 'video') return <VideoLesson lesson={lesson} course={course} onComplete={complete} />
    if (lesson.type === 'summary') return <SummaryLesson lesson={lesson} course={course} onComplete={complete} />
    return (
      <QuizLesson
        lesson={lesson}
        savedResult={savedQuizResult}
        courseDone={courseDone}
        onSubmit={handleQuizSubmit}
        onRetry={() => dispatch(quizResultReset({ courseId, lessonId: lesson.id }))}
        onContinue={next ? () => goTo(next) : undefined}
      />
    )
  }

  return (
    <div className="learning-page">
      <LearningHeader course={course} completed={completedCount} total={lessons.length} avatar={profile.avatar} />

      <div className="learning-layout">
        <main className="learning-main" key={lesson.id}>
          {renderLesson()}
        </main>

        <LessonNav prev={prev} next={next} onPrev={() => goTo(prev)} onNext={handleNext} />

        <ModuleSidebar
          courseId={courseId}
          modules={modules}
          activeLessonId={lesson.id}
          completedLessons={completedLessons}
          onReview={() => setReviewOpen(true)}
        />
      </div>

      <ReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} onSubmit={handleReview} />
      <Toast message={toast.message} onClose={toast.clear} />
    </div>
  )
}

export default LearningPage
