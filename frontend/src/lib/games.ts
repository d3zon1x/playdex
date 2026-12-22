import { api } from './api'
import type {
  FilterOption,
  Achievement,
  GameDetail,
  GameFilters,
  GameList,
  LibraryEntry,
  LibraryPatch,
  LibraryStatus,
} from './types'

export const GAMES_PAGE_SIZE = 12

export async function searchGames(filters: GameFilters) {
  const params = { ...catalogParams(filters), page: filters.page }
  const { data } = await api.get<GameList>('/api/games', { params })
  return data
}

/**
 * Only games allowed for `maxAge`, filtered on the backend (RAWG itself cannot filter by ESRB).
 * Paginated with a cursor instead of page numbers, because the total of allowed games is unknown.
 */
export async function searchGamesForAge(filters: GameFilters, maxAge: number, cursor: string | null) {
  const params = { ...catalogParams(filters), max_age: maxAge, ...(cursor ? { cursor } : {}) }
  const { data } = await api.get<GameList>('/api/games', { params })
  return data
}

function catalogParams(filters: GameFilters) {
  const params: Record<string, string | number> = { page_size: GAMES_PAGE_SIZE }
  if (filters.search) params.search = filters.search
  if (filters.genre != null) params.genres = filters.genre
  if (filters.platform != null) params.parent_platforms = filters.platform
  if (filters.ordering) params.ordering = filters.ordering
  const dates = releaseWindow(filters.yearFrom, filters.yearTo)
  if (dates) params.dates = dates
  return params
}

export async function fetchGenres() {
  const { data } = await api.get<FilterOption[]>('/api/genres')
  return data
}

export async function fetchPlatforms() {
  const { data } = await api.get<FilterOption[]>('/api/platforms')
  return data
}

/** RAWG wants `YYYY-MM-DD,YYYY-MM-DD`; an open end becomes a wide bound. */
function releaseWindow(from: number | null, to: number | null) {
  if (from == null && to == null) return null
  // An inverted range never gets here: the catalog does not query while yearRangeError() reports it.
  const start = from ?? 1970
  const end = to ?? new Date().getFullYear() + 5
  return `${start}-01-01,${end}-12-31`
}

export async function fetchGame(id: number) {
  const { data } = await api.get<GameDetail>(`/api/games/${id}`)
  return data
}

export async function fetchAchievements(id: number) {
  const { data } = await api.get<Achievement[]>(`/api/games/${id}/achievements`)
  return data
}

export async function fetchLibrary(status?: LibraryStatus) {
  const { data } = await api.get<LibraryEntry[]>('/api/library', {
    params: status ? { status } : undefined,
  })
  return data
}

export async function addToLibrary({ rawgId, status = 'backlog' }: { rawgId: number; status?: LibraryStatus }) {
  const { data } = await api.post<LibraryEntry>('/api/library', { rawg_id: rawgId, status })
  return data
}

export async function updateLibraryEntry(id: string, body: LibraryPatch) {
  const { data } = await api.patch<LibraryEntry>(`/api/library/${id}`, body)
  return data
}

export async function removeFromLibrary(id: string) {
  await api.delete(`/api/library/${id}`)
}
