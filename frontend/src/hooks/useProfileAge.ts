import { useSyncExternalStore } from 'react'
import { ageFrom, isValidBirthDate } from '../lib/age'

const KEY = 'playdex.birthDate'
/** Set once the visitor has answered the age prompt (with a date or by skipping it). */
const ANSWERED_KEY = 'playdex.ageAnswered'

let birthDate = readBirthDate()
let answered = birthDate != null || (read(ANSWERED_KEY) != null && read(KEY) == null)
const listeners = new Set<() => void>()

/**
 * The saved birth date, or null when there is none or it is not valid (a date from the future or
 * an impossible one saved by an older version). An invalid date used to switch the age filter off;
 * now it counts as unanswered, so the age prompt asks again.
 */
function readBirthDate() {
  const value = read(KEY)
  return value != null && isValidBirthDate(value) ? value : null
}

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
    birthDate = readBirthDate()
    answered = birthDate != null || (read(ANSWERED_KEY) != null && read(KEY) == null)
    emit()
  })
}

/**
 * Saves the answer to the age prompt; `null` means the visitor skipped it (no age limit).
 * An invalid date is not saved; callers validate with `isValidBirthDate` and show a message first.
 */
export function setBirthDate(value: string | null) {
  if (value != null && !isValidBirthDate(value)) return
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
