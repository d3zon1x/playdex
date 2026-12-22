/**
 * Validation of the release-year filter. Shared by the filter panel (message under the fields)
 * and the catalog (no API request while the range is wrong), so both always agree.
 */
export function yearRangeError(yearFrom: number | null, yearTo: number | null): string | null {
  if (yearFrom != null && yearTo != null && yearFrom > yearTo) {
    return '“From year” can’t be later than “To year”.'
  }
  return null
}
