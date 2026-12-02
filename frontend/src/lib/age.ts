const esrbMinAge: Record<string, number> = {
  Everyone: 0,
  'Everyone 10+': 10,
  Teen: 13,
  Mature: 17,
  'Adults Only': 18,
}

/** Minimum age for an ESRB label. Missing or unknown ratings are not restricted. */
export function minAge(esrb: string | null) {
  if (!esrb) return 0
  return esrbMinAge[esrb] ?? 0
}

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

/** No birth date means no limit, so an adult who skipped the field still sees every game. */
export function isAllowed(esrb: string | null, age: number | null) {
  return age == null || minAge(esrb) <= age
}
