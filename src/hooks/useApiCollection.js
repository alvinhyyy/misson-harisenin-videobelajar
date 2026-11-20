import { useCallback, useEffect, useState } from 'react'

// Keeps a list from an API resource in state and exposes CRUD actions that
// call the service first, then sync local state with the server response.
function useApiCollection(service, { sort } = {}) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [requestId, setRequestId] = useState(0)

  useEffect(() => {
    let active = true

    service
      .getAll()
      .then((data) => {
        if (!active) return
        setItems(sort ? [...data].sort(sort) : data)
        setError(null)
      })
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [service, sort, requestId])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    setRequestId((id) => id + 1)
  }, [])

  const create = useCallback(
    async (data) => {
      const created = await service.create(data)
      setItems((current) => [created, ...current])
      return created
    },
    [service],
  )

  const update = useCallback(
    async (id, changes) => {
      const updated = await service.update(id, changes)
      setItems((current) => current.map((item) => (item.id === id ? updated : item)))
      return updated
    },
    [service],
  )

  const remove = useCallback(
    async (id) => {
      await service.remove(id)
      setItems((current) => current.filter((item) => item.id !== id))
    },
    [service],
  )

  return { items, loading, error, reload, create, update, remove }
}

export default useApiCollection
