// Saves the browser-only slices to localStorage so they survive a refresh
const STORAGE_KEY = 'videobelajar:v3:state'
const PERSISTED_SLICES = ['profile', 'learning', 'reviews']

export function loadPersistedState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : undefined
  } catch {
    return undefined
  }
}

export function savePersistedState(state) {
  try {
    const snapshot = Object.fromEntries(PERSISTED_SLICES.map((key) => [key, state[key]]))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  } catch {
    // storage full or blocked: keep the in-memory state only
  }
}
