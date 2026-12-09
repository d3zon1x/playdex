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

/** Earliest birth date the profile accepts. */
export const MIN_BIRTH_DATE = '1900-01-01'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

/**
 * Today's calendar date (YYYY-MM-DD) in the user's time zone. `toISOString()` would give the UTC
 * date, which in Poland is still "yesterday" between midnight and 1:00 (2:00 in summer).
 */
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** A real calendar day written as YYYY-MM-DD, or null. */
function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  date.setFullYear(year) // years 0-99 would otherwise mean 1900-1999
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return { year, month, day }
}

/** True for a real date between MIN_BIRTH_DATE and today (in the user's time zone). */
export function isValidBirthDate(value: string, now = new Date()) {
  return parseDate(value) != null && value >= MIN_BIRTH_DATE && value <= localToday(now)
}

/** Age in full years, or null when the date is not a valid birth date (see isValidBirthDate). */
export function ageFrom(birthDate: string, now = new Date()) {
  const birth = parseDate(birthDate)
  if (!birth || !isValidBirthDate(birthDate, now)) return null

  let age = now.getFullYear() - birth.year
  const hadBirthday =
    now.getMonth() + 1 > birth.month || (now.getMonth() + 1 === birth.month && now.getDate() >= birth.day)
  if (!hadBirthday) age -= 1
  return age
}

/** No birth date means no limit, so an adult who skipped the field still sees every game. */
export function isAllowed(esrb: string | null, age: number | null) {
  return age == null || minAge(esrb) <= age
}
