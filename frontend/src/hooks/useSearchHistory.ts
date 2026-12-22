import { useSyncExternalStore } from 'react'
import { addToHistory, parseHistory } from '../lib/searchHistory'

// The last searches live in this browser only (localStorage), like the birth date.
const KEY = 'playdex.searchHistory'

let history = parseHistory(read())
const listeners = new Set<() => void>()

function read() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function write(next: string[]) {
  try {
    if (next.length) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage may be blocked (private mode); the history then lasts for this visit only.
  }
  history = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (typeof window !== 'undefined') {
  // Keep tabs in sync: a search in one tab shows up in the history of the others.
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return
    history = parseHistory(event.newValue)
    for (const listener of listeners) listener()
  })
}

export function useSearchHistory() {
  const items = useSyncExternalStore(subscribe, () => history, () => [] as string[])
  return {
    items,
    remember: (term: string) => {
      const next = addToHistory(history, term)
      if (next !== history) write(next)
    },
    clear: () => write([]),
  }
}
