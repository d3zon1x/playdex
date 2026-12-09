import { useSyncExternalStore } from 'react'
import { ageFrom } from '../lib/age'

const KEY = 'playdex.birthDate'
/** Set once the visitor has answered the age prompt (with a date or by skipping it). */
const ANSWERED_KEY = 'playdex.ageAnswered'

let birthDate = read(KEY)
let answered = birthDate != null || read(ANSWERED_KEY) != null
const listeners = new Set<() => void>()

function read(key: string) {
  try {
    return localStorage.getItem(key)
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
    if (event.key !== KEY && event.key !== ANSWERED_KEY && event.key !== null) return
    birthDate = read(KEY)
    answered = birthDate != null || read(ANSWERED_KEY) != null
    emit()
  })
}

/** Saves the answer to the age prompt; `null` means the visitor skipped it (no age limit). */
export function setBirthDate(value: string | null) {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
    localStorage.setItem(ANSWERED_KEY, '1')
  } catch {
    // The choice still applies for this visit when storage is blocked.
  }
  birthDate = value
  answered = true
  emit()
}

export function useProfileAge() {
  const current = useSyncExternalStore(subscribe, () => birthDate, () => null)
  const isAnswered = useSyncExternalStore(subscribe, () => answered, () => true)
  return { birthDate: current, setBirthDate, age: current ? ageFrom(current) : null, answered: isAnswered }
}
