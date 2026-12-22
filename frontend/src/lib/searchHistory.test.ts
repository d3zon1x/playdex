import { describe, expect, it } from 'vitest'
import { addToHistory, parseHistory, SEARCH_HISTORY_LIMIT } from './searchHistory'

describe('addToHistory', () => {
  it('puts the newest search first', () => {
    expect(addToHistory(['hades'], 'celeste')).toEqual(['celeste', 'hades'])
  })

  it('moves a repeated search to the front instead of duplicating it, ignoring case and spaces', () => {
    expect(addToHistory(['celeste', 'Hades', 'portal'], '  hades ')).toEqual(['hades', 'celeste', 'portal'])
  })

  it('keeps only the last 5 searches', () => {
    let history: string[] = []
    for (const term of ['a', 'b', 'c', 'd', 'e', 'f']) history = addToHistory(history, term)
    expect(history).toEqual(['f', 'e', 'd', 'c', 'b'])
    expect(history).toHaveLength(SEARCH_HISTORY_LIMIT)
  })

  it('ignores empty input and returns the same list', () => {
    const history = ['hades']
    expect(addToHistory(history, '   ')).toBe(history)
  })
})

describe('parseHistory', () => {
  it('reads a stored list', () => {
    expect(parseHistory('["hades","portal"]')).toEqual(['hades', 'portal'])
  })

  it('treats broken or foreign data as an empty history', () => {
    expect(parseHistory(null)).toEqual([])
    expect(parseHistory('not json')).toEqual([])
    expect(parseHistory('{"a":1}')).toEqual([])
    expect(parseHistory('["ok", 5, "", null]')).toEqual(['ok'])
  })
})
