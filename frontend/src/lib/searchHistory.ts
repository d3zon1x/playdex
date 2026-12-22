export const SEARCH_HISTORY_LIMIT = 5

/**
 * Put `term` at the front of the history: trimmed, without a case-insensitive duplicate,
 * and cut to the last SEARCH_HISTORY_LIMIT searches. Empty terms leave the history as it is.
 */
export function addToHistory(history: string[], term: string, limit = SEARCH_HISTORY_LIMIT): string[] {
  const clean = term.trim().replace(/\s+/g, ' ')
  if (!clean) return history
  const key = clean.toLocaleLowerCase('pl-PL')
  const rest = history.filter((item) => item.toLocaleLowerCase('pl-PL') !== key)
  return [clean, ...rest].slice(0, limit)
}

/** Read a stored history defensively: anything that is not a list of strings counts as empty. */
export function parseHistory(raw: string | null): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '').slice(0, SEARCH_HISTORY_LIMIT)
  } catch {
    return []
  }
}
