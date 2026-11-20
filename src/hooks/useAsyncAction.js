import { useCallback, useState } from 'react'

// Tracks pending/error state for a single async action such as a form submit
function useAsyncAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  const run = useCallback(async (action) => {
    setPending(true)
    setError(null)
    try {
      return await action()
    } catch (err) {
      setError(err)
      return undefined
    } finally {
      setPending(false)
    }
  }, [])

  return { run, pending, error }
}

export default useAsyncAction
