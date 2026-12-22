import type { LibraryEntry, LibraryStatus } from './types'

export type NamedCount = { name: string; count: number }

export type LibraryStats = {
  total: number
  byStatus: Record<LibraryStatus, number>
  /** Share of completed games, 0–100, rounded. */
  completedPercent: number
  ratedCount: number
  /** Average of the player's own 1–5 ratings, or null when nothing is rated yet. */
  averageRating: number | null
  /** How many games got each rating; index 0 = 1 star … index 4 = 5 stars. */
  ratingHistogram: [number, number, number, number, number]
  /** Most common first. A game counts once per genre / platform family it has. */
  genres: NamedCount[]
  platforms: NamedCount[]
}

/** Everything the /stats page shows, computed from the library entries alone (no extra requests). */
export function computeLibraryStats(entries: LibraryEntry[]): LibraryStats {
  const byStatus: Record<LibraryStatus, number> = { backlog: 0, playing: 0, completed: 0 }
  const ratingHistogram: LibraryStats['ratingHistogram'] = [0, 0, 0, 0, 0]
  const genres = new Map<string, number>()
  const platforms = new Map<string, number>()
  let ratingSum = 0
  let ratedCount = 0

  for (const entry of entries) {
    byStatus[entry.status] += 1

    const rating = entry.user_rating
    if (rating != null && rating >= 1 && rating <= 5) {
      ratingHistogram[rating - 1] += 1
      ratingSum += rating
      ratedCount += 1
    }

    for (const genre of new Set(entry.game.genres.map((item) => item.name))) {
      genres.set(genre, (genres.get(genre) ?? 0) + 1)
    }
    // A game on PlayStation 4 and 5 is still one PlayStation game.
    for (const family of new Set(entry.game.platforms.map((item) => platformFamily(item.name)))) {
      platforms.set(family, (platforms.get(family) ?? 0) + 1)
    }
  }

  const total = entries.length
  return {
    total,
    byStatus,
    completedPercent: total ? Math.round((byStatus.completed / total) * 100) : 0,
    ratedCount,
    averageRating: ratedCount ? ratingSum / ratedCount : null,
    ratingHistogram,
    genres: sortByCount(genres),
    platforms: sortByCount(platforms),
  }
}

/** RAWG lists single consoles ("PlayStation 5", "Xbox One"); the stats group them into families. */
export function platformFamily(name: string) {
  if (/^(PlayStation|PS )/i.test(name)) return 'PlayStation'
  if (/^Xbox/i.test(name)) return 'Xbox'
  if (/Nintendo|Wii|Game ?Boy|GameCube|^S?NES$/i.test(name)) return 'Nintendo'
  return name
}

function sortByCount(counts: Map<string, number>): NamedCount[] {
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}
