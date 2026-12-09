export type Genre = {
  id: number
  name: string
}

export type Platform = {
  id: number
  name: string
}

export type FilterOption = {
  id: number
  name: string
  slug: string
}

export type GameOrdering = '' | '-added' | '-rating' | '-metacritic' | '-released' | 'name'

/** Search state kept in the URL on the "Odkrywaj" page. Empty string / null = not set. */
export type GameFilters = {
  search: string
  genre: number | null
  platform: number | null
  yearFrom: number | null
  yearTo: number | null
  ordering: GameOrdering
  page: number
}

export type GameSummary = {
  id: number
  name: string
  slug: string
  released: string | null
  background_image: string | null
  rating: number | null
  ratings_count: number
  metacritic: number | null
  esrb_rating: string | null
  /** Minimum player age derived from ESRB on the backend; 0 = no limit. */
  min_age: number
  genres: Genre[]
  platforms: Platform[]
}

export type GameDetail = GameSummary & {
  description: string | null
}

export type GameList = {
  /** Total on RAWG; null in the age-filtered mode, where the total is unknown. */
  count: number | null
  page: number
  page_size: number
  results: GameSummary[]
  /** Age-filtered mode only: pass back as `cursor` to get the next portion; null = no more games. */
  next_cursor: string | null
}

export type LibraryStatus = 'backlog' | 'playing' | 'completed'

export type Achievement = {
  id: number
  name: string
  description: string
  image: string | null
  percent: number | null
}

export type LibraryEntry = {
  id: string
  status: LibraryStatus
  user_rating: number | null
  earned_achievement_ids: number[]
  achievement_total: number | null
  game: GameSummary
}

export type LibraryPatch = {
  status?: LibraryStatus
  user_rating?: number | null
  earned_achievement_ids?: number[]
}

export const libraryStatuses: LibraryStatus[] = ['backlog', 'playing', 'completed']

export const libraryStatusLabels: Record<LibraryStatus, string> = {
  backlog: 'Do zagrania',
  playing: 'W trakcie',
  completed: 'Ukończone',
}

export function isLibraryStatus(value: string): value is LibraryStatus {
  return libraryStatuses.some((status) => status === value)
}
