import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import PaymentLayout from '../../components/layout/PaymentLayout.jsx'
import PaymentMethodSelector from '../../components/payment/PaymentMethodSelector.jsx'
import OrderSummary from '../../components/payment/OrderSummary.jsx'
import CourseSummaryCard from '../../components/course/CourseSummaryCard.jsx'
import Button from '../../components/ui/Button.jsx'
import { ADMIN_FEE } from '../../data/payments.js'
import { useDispatch, useSelector } from 'react-redux'
import { selectCourseById } from '../../store/redux/slices/coursesSlice.js'
import { createOrder } from '../../store/redux/slices/ordersSlice.js'
import { selectEnrollment } from '../../store/redux/slices/learningSlice.js'
import StatusView from '../../components/ui/StatusView.jsx'
import useDataStatus from '../../hooks/useDataStatus.js'
import useAsyncAction from '../../hooks/useAsyncAction.js'
import usePageTitle from '../../hooks/usePageTitle.js'

function CheckoutPage() {
  usePageTitle('Metode Pembayaran')
  const { courseId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const status = useDataStatus({ orders: true })
  const [methodId, setMethodId] = useState('bca')
  const action = useAsyncAction()
  const course = useSelector((state) => selectCourseById(state, courseId))
  const enrollment = useSelector((state) => selectEnrollment(state, courseId))

  if (!status.ready) {
    return (
      <PaymentLayout step={0}>
        <StatusView {...status} />
      </PaymentLayout>
    )
  }
  if (!course) return <Navigate to="/kelas" replace />
  if (enrollment) return <Navigate to={`/belajar/${courseId}`} replace />

  const handleBuy = async () => {
    const order = await action.run(() => dispatch(createOrder({ courseId, methodId })).unwrap())
    if (order) navigate(`/pembayaran/${order.id}`)
  }

  return (
    <PaymentLayout step={0}>
      <div className="payment-layout">
        <div className="payment-column">
          <section className="card payment-card">
            <h1 className="heading-6">Metode Pembayaran</h1>
            <PaymentMethodSelector value={methodId} onChange={setMethodId} />
          </section>

          <section className="card payment-card">
            <OrderSummary
              rows={[
                { label: `Video Learning: ${course.title}`, value: course.price },
                { label: 'Biaya Admin', value: ADMIN_FEE },
              ]}
              total={course.price + ADMIN_FEE}
            >
              <Button className="block-button" onClick={handleBuy} disabled={action.pending} aria-busy={action.pending}>
                {action.pending ? 'Memproses...' : 'Beli Sekarang'}
              </Button>
              {action.error && <p className="form-error action-error" role="alert">{action.error.message}</p>}
            </OrderSummary>
          </section>
        </div>

        <CourseSummaryCard course={course} showImage className="payment-course" />
      </div>
    </PaymentLayout>
  )
}

export default CheckoutPage
