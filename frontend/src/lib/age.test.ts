import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ageFrom, isValidBirthDate, localToday } from './age'

// Tests run in Europe/Warsaw (see `test.env` in vite.config.ts).

/** Sets "now" to a wall-clock time in Warsaw, e.g. warsaw('2026-12-09T00:30'). */
function warsaw(localDateTime: string) {
  const [date, time] = localDateTime.split('T')
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  vi.setSystemTime(new Date(year, month - 1, day, hour, minute))
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('localToday', () => {
  it('runs in the Warsaw time zone', () => {
    expect(new Date('2026-12-08T23:30:00Z').getHours()).toBe(0)
  })

  it('gives the Polish date at 00:30 in winter, when UTC is still on the previous day', () => {
    warsaw('2026-12-09T00:30')
    expect(new Date().toISOString().slice(0, 10)).toBe('2026-12-08')
    expect(localToday()).toBe('2026-12-09')
  })

  it('gives the Polish date at 01:30 in summer (UTC+2)', () => {
    warsaw('2026-07-09T01:30')
    expect(new Date().toISOString().slice(0, 10)).toBe('2026-07-08')
    expect(localToday()).toBe('2026-07-09')
  })

  it('pads month and day', () => {
    warsaw('2026-03-05T12:00')
    expect(localToday()).toBe('2026-03-05')
  })
})

describe('isValidBirthDate', () => {
  it('accepts today and rejects tomorrow, also at 00:30', () => {
    warsaw('2026-12-09T00:30')
    expect(isValidBirthDate('2026-12-09')).toBe(true)
    expect(isValidBirthDate('2026-12-10')).toBe(false)
  })

  it('rejects dates from the future', () => {
    warsaw('2026-12-09T12:00')
    expect(isValidBirthDate('2030-01-01')).toBe(false)
  })

  it('accepts dates from 1900-01-01 on', () => {
    warsaw('2026-12-09T12:00')
    expect(isValidBirthDate('1900-01-01')).toBe(true)
    expect(isValidBirthDate('1899-12-31')).toBe(false)
    expect(isValidBirthDate('0201-05-05')).toBe(false)
  })

  it.each(['', 'abc', '2016-1-1', '01.01.2016', '2016-01-01T00:00', '2015-02-29', '2016-02-30', '2016-13-01', '2016-00-10'])(
    'rejects %j',
    (value) => {
      warsaw('2026-12-09T12:00')
      expect(isValidBirthDate(value)).toBe(false)
    },
  )
})

describe('ageFrom', () => {
  it('adds a year on the birthday itself, not the day before', () => {
    warsaw('2026-12-09T00:30')
    expect(ageFrom('2016-12-09')).toBe(10)
    expect(ageFrom('2016-12-10')).toBe(9)
  })

  it('counts someone born on 29 February a year older from 1 March in non-leap years', () => {
    warsaw('2026-02-28T12:00')
    expect(ageFrom('2008-02-29')).toBe(17)
    warsaw('2026-03-01T12:00')
    expect(ageFrom('2008-02-29')).toBe(18)
    warsaw('2028-02-29T12:00')
    expect(ageFrom('2008-02-29')).toBe(20)
  })

  it('is 0 for a baby born today', () => {
    warsaw('2026-12-09T12:00')
    expect(ageFrom('2026-12-09')).toBe(0)
  })

  it('returns null for invalid dates instead of a number', () => {
    warsaw('2026-12-09T12:00')
    expect(ageFrom('2026-12-10')).toBeNull()
    expect(ageFrom('0201-05-05')).toBeNull()
    expect(ageFrom('2016-02-30')).toBeNull()
    expect(ageFrom('abc')).toBeNull()
  })
})

// The ESRB -> minimum age mapping lives on the backend: backend/tests/test_age_filter.py.
