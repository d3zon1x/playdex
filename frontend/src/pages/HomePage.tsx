import { useEffect, useState } from 'react'
import { ErrorState } from '../components/ErrorState'
import { GameCard } from '../components/GameCard'
import { GameFilters } from '../components/GameFilters'
import { GameGridSkeleton } from '../components/Skeleton'
import { useDebouncedCallback } from '../hooks/useDebouncedCallback'
import { useGameFilters } from '../hooks/useGameFilters'
import { useGames, useGamesForAge } from '../hooks/useGames'
import { useProfileAge } from '../hooks/useProfileAge'
import { useSearchHistory } from '../hooks/useSearchHistory'
import { useLibraryMembership } from '../hooks/useLibraryMembership'
import { apiErrorMessage } from '../lib/api'
import { yearRangeError } from '../lib/filters'
import { GAMES_PAGE_SIZE } from '../lib/games'

const SEARCH_DEBOUNCE_MS = 400
// With an age filter one portion may come back short (the backend reads at most 5 RAWG pages per
// request). Load further portions automatically until the first screen is full, but not forever.
const MAX_AUTO_PORTIONS = 4

export function HomePage() {
  const { filters, setFilters, clearFilters, resetAll, activeCount } = useGameFilters()
  const { search, page } = filters
  const membership = useLibraryMembership()

  // Tekst w polu wyszukiwania; do URL trafia dopiero po chwili bez pisania.
  const [draft, setDraft] = useState(search)
  const [syncedSearch, setSyncedSearch] = useState(search)
  if (search !== syncedSearch) {
    // URL zmienił się z zewnątrz (wstecz/dalej, „Wyczyść filtry”) — pokaż to w polu.
    setSyncedSearch(search)
    if (search !== draft.trim()) setDraft(search)
  }
  const debouncedSearch = useDebouncedCallback(
    (value: string) => setFilters({ search: value }, { replace: true }),
    SEARCH_DEBOUNCE_MS,
  )

  // Historia zapisuje wyszukiwanie zatwierdzone (Enter, „Szukaj”, wyjście z pola),
  // a nie każdą literę pisaną po drodze.
  const history = useSearchHistory()
  const applySearch = (term: string) => {
    debouncedSearch.cancel()
    setDraft(term)
    setFilters({ search: term })
    history.remember(term)
  }

  // With a birth date the backend returns only games allowed for that age, in portions
  // („Załaduj więcej”); without it the catalog has numbered pages as before.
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

  return (
    <section>
      <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Katalog gier</p>
      <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight">
        Odkrywaj gry i zbieraj własną bibliotekę
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
        Szukaj tytułów, przeglądaj opisy i oceny, a potem oznaczaj je jako „Do zagrania”, „W trakcie” albo
        „Ukończone”.
      </p>

      <form
        className="mt-8 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault()
          applySearch(draft.trim())
        }}
      >
        <label className="sr-only" htmlFor="game-search">
          Szukaj gry
        </label>
        <input
          id="game-search"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
            debouncedSearch.run(event.target.value.trim())
          }}
          onBlur={() => history.remember(draft)}
          placeholder="Szukaj gry, np. Hades"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-slate-100 outline-none placeholder:text-slate-500 focus:border-white/30"
        />
        <button
          type="submit"
          className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-slate-950 hover:bg-slate-200"
        >
          Szukaj
        </button>
      </form>

      {history.items.length > 0 && (
        <div role="group" aria-label="Ostatnie wyszukiwania" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-400">Ostatnie wyszukiwania:</span>
          {history.items.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => applySearch(term)}
              className="rounded-full border border-white/10 px-3 py-1 text-slate-200 hover:bg-white/10"
            >
              {term}
            </button>
          ))}
          <button
            type="button"
            onClick={history.clear}
            className="ml-1 text-slate-400 underline hover:text-slate-200"
          >
            Wyczyść historię
          </button>
        </div>
      )}

      <GameFilters filters={filters} activeCount={activeCount} onChange={setFilters} onClear={clearFilters} />

      {!rangeError && (
        <div className="mt-8">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 className="text-xl font-medium">
              {search ? `Wyniki dla „${search}”` : activeCount > 0 ? 'Gry według filtrów' : 'Popularne gry'}
            </h2>
            {!ageMode && paged.data && (
              <span className="text-sm text-slate-400">{count.toLocaleString('pl-PL')} gier</span>
            )}
          </div>
          {ageMode && (
            <p className="mt-2 text-sm text-slate-400">
              Pokazujemy tylko gry odpowiednie dla Twojego wieku (według klasyfikacji ESRB).
            </p>
          )}
          {isPending && <GameGridSkeleton />}
          {!ageMode && paged.isError && (
            <ErrorState
              message={apiErrorMessage(paged.error, 'Nie udało się pobrać gier z katalogu.')}
              retrying={paged.isFetching}
              onRetry={() => void paged.refetch()}
            />
          )}
          {ageMode && forAge.isError && !forAge.isFetchNextPageError && (
            <ErrorState
              message={apiErrorMessage(forAge.error, 'Nie udało się pobrać gier z katalogu.')}
              retrying={forAge.isFetching}
              onRetry={() => void forAge.refetch()}
            />
          )}
          {membership.add.isError && (
            <p className="mt-4 text-rose-300">
              {apiErrorMessage(membership.add.error, 'Nie udało się dodać gry do biblioteki.')}
            </p>
          )}
          {!ageMode && paged.isSuccess && paged.data.results.length === 0 && count > 0 && (
            // np. stary link z ?page=5, a wyników jest teraz mniej
            <p className="mt-4 text-slate-300">
              Ta strona jest pusta.
              <button type="button" onClick={() => goToPage(1)} className="ml-2 underline hover:text-white">
                Wróć do pierwszej strony
              </button>
            </p>
          )}
          {((!ageMode && paged.isSuccess && count === 0) ||
            (ageMode && forAge.isSuccess && results.length === 0 && !forAge.hasNextPage)) && (
            <p className="mt-4 text-slate-300">
              {ageMode ? 'Brak gier dla tego zapytania odpowiednich dla Twojego wieku.' : 'Brak gier dla tego zapytania.'}
              {(activeCount > 0 || search) && (
                <button type="button" onClick={resetAll} className="ml-2 underline hover:text-white">
                  Wyczyść wyszukiwanie i filtry
                </button>
              )}
            </p>
          )}
          {results.length > 0 && (
            <div
              aria-busy={isPlaceholder}
              className={`mt-4 grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${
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
              message={apiErrorMessage(forAge.error, 'Nie udało się pobrać kolejnych gier.')}
              retrying={forAge.isFetchingNextPage}
              onRetry={() => void forAge.fetchNextPage()}
            />
          )}
          {ageMode && forAge.hasNextPage && !forAge.isFetchNextPageError && (
            <div className="mt-6">
              <button
                type="button"
                className="rounded-full border border-white/15 px-4 py-2 text-sm hover:bg-white/10 disabled:text-slate-500"
                disabled={forAge.isFetchingNextPage}
                onClick={() => void forAge.fetchNextPage()}
              >
                {forAge.isFetchingNextPage ? 'Ładowanie…' : 'Załaduj więcej'}
              </button>
            </div>
          )}
          {!ageMode && paged.data && count > paged.data.page_size && (
            <div className="mt-6 flex items-center gap-3 text-sm">
              <button
                type="button"
                className="rounded-full border border-white/10 px-3 py-1.5 disabled:text-slate-600"
                disabled={!canGoBack}
                onClick={() => goToPage(page - 1)}
              >
                Poprzednia
              </button>
              <span className="text-slate-400">
                Strona {page}
                {totalPages ? ` z ${totalPages.toLocaleString('pl-PL')}` : ''}
              </span>
              <button
                type="button"
                className="rounded-full border border-white/10 px-3 py-1.5 disabled:text-slate-600"
                disabled={!canGoForward}
                onClick={() => goToPage(page + 1)}
              >
                Następna
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}