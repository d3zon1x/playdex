import { describe, expect, it } from 'vitest'
import { yearRangeError } from './filters'

describe('yearRangeError', () => {
  it('accepts an empty or one-sided range', () => {
    expect(yearRangeError(null, null)).toBeNull()
    expect(yearRangeError(2010, null)).toBeNull()
    expect(yearRangeError(null, 2010)).toBeNull()
  })

  it('accepts a range in order, including a single year', () => {
    expect(yearRangeError(2010, 2020)).toBeNull()
    expect(yearRangeError(2015, 2015)).toBeNull()
  })

  it('reports "from" later than "to"', () => {
    expect(yearRangeError(2021, 2020)).toMatch(/From year/)
  })
})
