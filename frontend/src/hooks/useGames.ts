import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAchievements, fetchGame, fetchGenres, fetchPlatforms, searchGames } from '../lib/games'
import type { GameFilters } from '../lib/types'

export function useGames(filters: GameFilters) {
  return useQuery({
    queryKey: ['games', filters],
    queryFn: () => searchGames(filters),
    placeholderData: keepPreviousData,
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
