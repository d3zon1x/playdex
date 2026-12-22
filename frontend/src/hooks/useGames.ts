import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchAchievements,
  fetchGame,
  fetchGenres,
  fetchPlatforms,
  searchGames,
  searchGamesForAge,
} from '../lib/games'
import type { GameFilters } from '../lib/types'

export function useGames(filters: GameFilters, enabled = true) {
  return useQuery({
    queryKey: ['games', filters],
    queryFn: () => searchGames(filters),
    placeholderData: keepPreviousData,
    enabled,
    retry: false,
  })
}

/** Catalog limited to games allowed for `maxAge`, loaded in portions („Załaduj więcej”). */
export function useGamesForAge(filters: GameFilters, maxAge: number | null, enabled = true) {
  // The page number does not apply here, so it is left out of the key.
  const { page: _page, ...withoutPage } = filters
  return useInfiniteQuery({
    queryKey: ['games', 'age', withoutPage, maxAge],
    queryFn: ({ pageParam }) => searchGamesForAge(filters, maxAge ?? 0, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    placeholderData: keepPreviousData,
    enabled: enabled && maxAge != null,
    retry: false,
  })
}

export function useGame(rawgId: number, enabled = true) {
  return useQuery({
    queryKey: ['game', rawgId],
    queryFn: () => fetchGame(rawgId),
    enabled,
    retry: false,
  })
}

export function useAchievements(rawgId: number, enabled: boolean) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ['achievements', rawgId],
    queryFn: async () => {
      const achievements = await fetchAchievements(rawgId)
      // The response stores the total on the library entry, so refresh the progress label.
      await queryClient.invalidateQueries({ queryKey: ['library'] })
      return achievements
    },
    enabled,
    retry: false,
  })
}

// Gatunki i platformy prawie się nie zmieniają — nie odpytujemy ich ponownie w trakcie sesji.
export function useGenres() {
  return useQuery({ queryKey: ['genres'], queryFn: fetchGenres, staleTime: Infinity, retry: false })
}

export function usePlatforms() {
  return useQuery({ queryKey: ['platforms'], queryFn: fetchPlatforms, staleTime: Infinity, retry: false })
}
