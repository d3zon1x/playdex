import { useSyncExternalStore } from 'react'
import { ageFrom } from '../lib/age'

const KEY = 'playdex.birthDate'

let birthDate = readBirthDate()
const listeners = new Set<() => void>()

function readBirthDate() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return
    birthDate = event.newValue
    emit()
  })
}

export function setBirthDate(value: string | null) {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
  } catch {
    // The choice still applies for this visit when storage is blocked.
  }
  birthDate = value
  emit()
}

export function useProfileAge() {
  const current = useSyncExternalStore(subscribe, () => birthDate, () => null)
  return { birthDate: current, setBirthDate, age: current ? ageFrom(current) : null }
}
