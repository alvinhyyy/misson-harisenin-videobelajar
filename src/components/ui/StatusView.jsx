import Button from './Button.jsx'

function StatusView({ loading, error, onRetry, label = 'Memuat data...' }) {
  if (loading) {
    return (
      <div className="status-view" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>{label}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="status-view status-view-error" role="alert">
        <p className="body-medium-bold">Gagal memuat data</p>
        <p>{error.message}</p>
        {onRetry && <Button onClick={onRetry}>Coba Lagi</Button>}
      </div>
    )
  }

  return null
}

export default StatusView
