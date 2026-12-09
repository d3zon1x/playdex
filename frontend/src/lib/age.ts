// The ESRB -> minimum age mapping lives on the backend (backend/app/services/age.py) and comes
// with every game as `min_age`, so there is a single copy of it.

/** Age in full years, or null when the date is missing or not a real calendar day. */
export function ageFrom(birthDate: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const birth = new Date(year, month - 1, day)
  if (birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return null

  const today = new Date()
  let age = today.getFullYear() - year
  if (today < new Date(today.getFullYear(), month - 1, day)) age -= 1
  if (age < 0 || age > 120) return null
  return age
}

