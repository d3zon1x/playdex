import { useEffect, useState } from 'react'
import { ErrorState } from '../components/ErrorState'
import { GameCard } from '../components/GameCard'
import { GameFilters } from '../components/GameFilters'
import { GameGridSkeleton } from '../components/Skeleton'
import { SearchIcon } from '../components/icons'
import { useDebouncedCallback } from '../hooks/useDebouncedCallback'
import { useGameFilters } from '../hooks/useGameFilters'
import { useGames, useGamesForAge } from '../hooks/useGames'
import { useProfileAge } from '../hooks/useProfileAge'
import { useSearchHistory } from '../hooks/useSearchHistory'
import { useLibraryMembership } from '../hooks/useLibraryMembership'
import { apiErrorMessage } from '../lib/api'
import { yearRangeError } from '../lib/filters'
import { GAMES_PAGE_SIZE } from '../lib/games'
import { buttonLink, buttonPrimaryLarge, buttonSecondary, buttonSecondaryLarge, errorText, pill, textFieldWithIcon } from '../lib/ui'

const SEARCH_DEBOUNCE_MS = 400
// With an age filter one portion may come back short (the backend reads at most 5 RAWG pages per
// request). Load further portions automatically until the first screen is full, but not forever.
const MAX_AUTO_PORTIONS = 4

export function HomePage() {
  const { filters, setFilters, clearFilters, resetAll, activeCount } = useGameFilters()
  const { search, page } = filters
  const membership = useLibraryMembership()

  // Text in the search field; it reaches the URL only after a short pause in typing.
  const [draft, setDraft] = useState(search)
  const [syncedSearch, setSyncedSearch] = useState(search)
  if (search !== syncedSearch) {
    // The URL changed from outside (back/forward, “Clear filters”), so show it in the field.
    setSyncedSearch(search)
    if (search !== draft.trim()) setDraft(search)
  }
  const debouncedSearch = useDebouncedCallback(
    (value: string) => setFilters({ search: value }, { replace: true }),
    SEARCH_DEBOUNCE_MS,
  )

  // The history keeps a confirmed search (Enter, “Search”, leaving the field),
  // not every letter typed on the way.
  const history = useSearchHistory()
  const applySearch = (term: string) => {
    debouncedSearch.cancel()
    setDraft(term)
    setFilters({ search: term })
    history.remember(term)
  }

  // With a birth date the backend returns only games allowed for that age, in portions
  // (“Load more”); without it the catalog has numbered pages as before.
  const { age } = useProfileAge()
  const ageMode = age != null
  // A wrong year range is shown under the filters and nothing is sent to the API.
  const rangeError = yearRangeError(filters.yearFrom, filters.yearTo)
  const paged = useGames(filters, !ageMode && !rangeError)
  const forAge = useGamesForAge(filters, age, !rangeError)

  const results = ageMode ? (forAge.data?.pages.flatMap((portion) => portion.results) ?? []) : (paged.data?.results ?? [])
  const isPending = ageMode ? forAge.isPending && forAge.isFetching : paged.isPending && paged.isFetching
  const isPlaceholder = ageMode ? forAge.isPlaceholderData : paged.isPlaceholderData
  const loadedPortions = forAge.data?.pages.length ?? 0

  useEffect(() => {
    if (!ageMode || !forAge.hasNextPage || forAge.isFetching || forAge.isError) return
    if (results.length >= GAMES_PAGE_SIZE || loadedPortions >= MAX_AUTO_PORTIONS) return
    void forAge.fetchNextPage()
  }, [ageMode, forAge, results.length, loadedPortions])

  const count = paged.data?.count ?? 0
  const canGoBack = page > 1
  const canGoForward = paged.data ? paged.data.page * paged.data.page_size < count : false
  const totalPages = paged.data ? Math.max(1, Math.ceil(count / paged.data.page_size)) : null

  const goToPage = (next: number) => {
    setFilters({ page: next })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const heading = search ? `Results for “${search}”` : activeCount > 0 ? 'Filtered games' : 'Popular games'

  return (
    <section>
      <div className="mb-8 mt-4 max-w-3xl">
        <h1 className="m-0 text-[clamp(36px,6vw,56px)] font-bold leading-[1.02] tracking-[-0.04em]">
          Find your next game.
        </h1>
        <p className="mt-3 text-lg text-pd-muted">
          Search the catalog, check ratings, and keep track of what you play.
        </p>
      </div>

      <form
        role="search"
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          applySearch(draft.trim())
        }}
      >
        <label className="sr-only" htmlFor="game-search">
          Search games
        </label>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-pd-muted" />
          <input
            id="game-search"
            type="search"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              debouncedSearch.run(event.target.value.trim())
            }}
            onBlur={() => history.remember(draft)}
            placeholder="Search games, e.g. Hades"
            className={textFieldWithIcon}
          />
        </div>
        <button type="submit" className={buttonPrimaryLarge}>
          Search
        </button>
      </form>

      {history.items.length > 0 && (
        <div role="group" aria-label="Recent searches" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-pd-muted">Recent:</span>
          {history.items.map((term) => (
            <button key={term} type="button" onClick={() => applySearch(term)} className={pill}>
              {term}
            </button>
          ))}
          <button type="button" onClick={history.clear} className={`ml-1 ${buttonLink}`}>
            Clear history
          </button>
        </div>
      )}

      <GameFilters filters={filters} activeCount={activeCount} onChange={setFilters} onClear={clearFilters} />

      {!rangeError && (
        <div className="mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="m-0 text-2xl font-bold tracking-tight">{heading}</h2>
            {!ageMode && paged.data && (
              <span className="rounded-full bg-pd-surface px-3 py-1 font-numeric text-sm text-pd-muted">
                {count.toLocaleString('en-US')}
              </span>
            )}
          </div>
          {ageMode && (
            <p className="mt-2 text-sm text-pd-muted">Showing only games suitable for your age (ESRB rating).</p>
          )}
          {isPending && <GameGridSkeleton />}
          {!ageMode && paged.isError && (
            <ErrorState
              message={apiErrorMessage(paged.error, 'Could not load games from the catalog.')}
              retrying={paged.isFetching}
              onRetry={() => void paged.refetch()}
            />
          )}
          {ageMode && forAge.isError && !forAge.isFetchNextPageError && (
            <ErrorState
              message={apiErrorMessage(forAge.error, 'Could not load games from the catalog.')}
              retrying={forAge.isFetching}
              onRetry={() => void forAge.refetch()}
            />
          )}
          {membership.add.isError && (
            <p role="alert" className={`mt-4 ${errorText}`}>
              {apiErrorMessage(membership.add.error, 'Could not add the game to your library.')}
            </p>
          )}
          {!ageMode && paged.isSuccess && paged.data.results.length === 0 && count > 0 && (
            // e.g. an old link with ?page=5 after the results got shorter
            <p className="mt-4 text-pd-muted">
              This page is empty.
              <button type="button" onClick={() => goToPage(1)} className={`ml-2 ${buttonLink}`}>
                Back to the first page
              </button>
            </p>
          )}
          {((!ageMode && paged.isSuccess && count === 0) ||
            (ageMode && forAge.isSuccess && results.length === 0 && !forAge.hasNextPage)) && (
            <div className="mt-4 rounded-tile bg-pd-surface p-7">
              <p className="m-0 text-lg font-semibold">
                {ageMode ? 'No games for this search suit your age.' : 'No games match this search.'}
              </p>
              {(activeCount > 0 || search) && (
                <button type="button" onClick={resetAll} className={`mt-4 ${buttonSecondary}`}>
                  Clear search and filters
                </button>
              )}
            </div>
          )}
          {results.length > 0 && (
            <div
              aria-busy={isPlaceholder}
              className={`mt-5 grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
                isPlaceholder ? 'opacity-50' : ''
              }`}
            >
              {results.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  inLibrary={membership.ids.has(game.id)}
                  disabled={membership.library.isPending}
                  pending={membership.add.isPending && membership.add.variables?.rawgId === game.id}
                  libraryUnavailable={membership.library.isError}
                  onAdd={(rawgId) => membership.add.mutate({ rawgId })}
                />
              ))}
            </div>
          )}
          {ageMode && forAge.isFetchNextPageError && (
            <ErrorState
              message={apiErrorMessage(forAge.error, 'Could not load more games.')}
              retrying={forAge.isFetchingNextPage}
              onRetry={() => void forAge.fetchNextPage()}
            />
          )}
          {ageMode && forAge.hasNextPage && !forAge.isFetchNextPageError && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                className={buttonSecondaryLarge}
                disabled={forAge.isFetchingNextPage}
                onClick={() => void forAge.fetchNextPage()}
              >
                {forAge.isFetchingNextPage ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
          {!ageMode && paged.data && count > paged.data.page_size && (
            <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3 text-sm">
              <button type="button" className={buttonSecondary} disabled={!canGoBack} onClick={() => goToPage(page - 1)}>
                Previous
              </button>
              <span className="font-numeric text-pd-muted">
                {page}
                {totalPages ? ` / ${totalPages.toLocaleString('en-US')}` : ''}
              </span>
              <button
                type="button"
                className={buttonSecondary}
                disabled={!canGoForward}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  )
}
