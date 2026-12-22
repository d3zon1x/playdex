import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorState } from '../components/ErrorState'
import { StarIcon } from '../components/icons'
import { LibraryListSkeleton } from '../components/Skeleton'
import { StarRating } from '../components/StarRating'
import { useAchievements } from '../hooks/useGames'
import { useLibraryMembership } from '../hooks/useLibraryMembership'
import { apiErrorMessage } from '../lib/api'
import {
  isLibraryStatus,
  libraryStatusLabels,
  libraryStatuses,
  type LibraryEntry,
  type LibraryStatus,
} from '../lib/types'
import { buttonDangerLink, buttonPrimary, errorText, selectInline } from '../lib/ui'

export function LibraryPage() {
  const [params, setParams] = useSearchParams()
  const rawStatus = params.get('status')
  const status: LibraryStatus | 'all' = rawStatus && isLibraryStatus(rawStatus) ? rawStatus : 'all'
  const membership = useLibraryMembership()
  const { library, update, remove, entries } = membership

  const counts = useMemo(() => {
    const next: Record<LibraryStatus | 'all', number> = {
      all: entries.length,
      backlog: 0,
      playing: 0,
      completed: 0,
    }
    for (const entry of entries) next[entry.status] += 1
    return next
  }, [entries])

  const visible = status === 'all' ? entries : entries.filter((entry) => entry.status === status)
  const average = useMemo(() => averageRating(entries), [entries])

  const setStatus = (next: LibraryStatus | 'all') => {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current)
        if (next === 'all') updated.delete('status')
        else updated.set('status', next)
        return updated
      },
      { replace: false },
    )
  }

  return (
    <section>
      <div className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0 text-[clamp(36px,6vw,56px)] font-bold leading-none tracking-[-0.04em]">Library</h1>
        {library.isSuccess && (
          <span className="inline-flex items-center gap-2 rounded-full bg-pd-surface px-4 py-2 text-sm">
            <StarIcon className="size-4 text-pd-accent" />
            {average == null ? (
              <span className="text-pd-muted">No ratings yet</span>
            ) : (
              <>
                <span className="font-numeric font-semibold">{average.toFixed(1)}</span>
                <span className="text-pd-muted">average rating</span>
              </>
            )}
          </span>
        )}
      </div>

      <div role="group" aria-label="Filter by status" className="flex w-fit max-w-full flex-wrap gap-1 rounded-full bg-pd-surface p-1">
        <FilterButton active={status === 'all'} count={library.isSuccess ? counts.all : null} onClick={() => setStatus('all')}>
          All
        </FilterButton>
        {libraryStatuses.map((value) => (
          <FilterButton
            key={value}
            active={status === value}
            count={library.isSuccess ? counts[value] : null}
            onClick={() => setStatus(value)}
          >
            {libraryStatusLabels[value]}
          </FilterButton>
        ))}
      </div>

      {update.isError && (
        <p role="alert" className={`mt-4 ${errorText}`}>
          {apiErrorMessage(update.error, 'Could not save your changes.')}
        </p>
      )}
      {remove.isError && (
        <p role="alert" className={`mt-4 ${errorText}`}>
          {apiErrorMessage(remove.error, 'Could not remove the game from your library.')}
        </p>
      )}

      <div className="mt-6">
        {library.isPending && <LibraryListSkeleton />}
        {library.isError && (
          <ErrorState
            message={apiErrorMessage(library.error, 'Could not load your library.')}
            retrying={library.isFetching}
            onRetry={() => void library.refetch()}
          />
        )}
        {library.isSuccess && visible.length === 0 && (
          <div className="flex flex-col items-start gap-4 rounded-tile bg-pd-surface p-7">
            <p className="m-0 text-lg font-semibold">
              {status === 'all' ? 'Your library is empty.' : `No games with the status “${libraryStatusLabels[status]}”.`}
            </p>
            {status === 'all' && (
              <>
                <p className="m-0 text-pd-muted">Search for a game and add it to start your collection.</p>
                <Link to="/" className={buttonPrimary}>
                  Discover games
                </Link>
              </>
            )}
          </div>
        )}
        {library.isSuccess && visible.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {visible.map((entry) => {
              const busy =
                (update.isPending && update.variables?.id === entry.id) ||
                (remove.isPending && remove.variables === entry.id)
              return (
                <li key={entry.id} className="flex flex-col gap-4 rounded-tile bg-pd-surface p-4 sm:flex-row sm:items-center">
                  {entry.achievement_total == null && <LibraryAchievementSync rawgId={entry.game.id} />}
                  <Link
                    to={`/games/${entry.game.id}`}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="block shrink-0 overflow-hidden rounded-2xl bg-pd-raised sm:w-48"
                  >
                    {entry.game.background_image ? (
                      <img src={entry.game.background_image} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
                    ) : (
                      <span className="flex aspect-[16/10] items-center justify-center text-sm text-pd-muted">No cover</span>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <div>
                      <Link
                        to={`/games/${entry.game.id}`}
                        className="text-lg font-semibold leading-snug transition hover:text-pd-accent"
                      >
                        {entry.game.name}
                      </Link>
                      <p className="m-0 mt-1 text-sm text-pd-muted">
                        {[entry.game.released?.slice(0, 4), achievementProgress(entry)].filter(Boolean).join(' · ') ||
                          'Release date unknown'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                      <label className="sr-only" htmlFor={`status-${entry.id}`}>
                        Status of {entry.game.name}
                      </label>
                      <select
                        id={`status-${entry.id}`}
                        className={selectInline}
                        value={entry.status}
                        disabled={busy}
                        onChange={(event) => {
                          const value = event.target.value
                          if (!isLibraryStatus(value)) return
                          update.mutate({ id: entry.id, body: { status: value } })
                        }}
                      >
                        {libraryStatuses.map((value) => (
                          <option key={value} value={value}>
                            {libraryStatusLabels[value]}
                          </option>
                        ))}
                      </select>
                      <StarRating
                        value={entry.user_rating}
                        disabled={busy}
                        onChange={(rating) => update.mutate({ id: entry.id, body: { user_rating: rating } })}
                      />
                      <button
                        type="button"
                        className={`${buttonDangerLink} sm:ml-auto`}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Remove “${entry.game.name}” from your library?`)) {
                            remove.mutate(entry.id)
                          }
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function LibraryAchievementSync({ rawgId }: { rawgId: number }) {
  useAchievements(rawgId, true)
  return null
}

function achievementProgress(entry: LibraryEntry) {
  if (entry.achievement_total == null) return ''
  if (entry.achievement_total === 0) return 'No achievements'
  const earned = entry.earned_achievement_ids?.length ?? 0
  return `${earned} / ${entry.achievement_total} achievements`
}

function averageRating(entries: LibraryEntry[]) {
  const ratings = entries.flatMap((entry) => (entry.user_rating == null ? [] : [entry.user_rating]))
  if (ratings.length === 0) return null
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
}

function FilterButton({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean
  count: number | null
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm transition ${
        active ? 'bg-pd-text font-medium text-pd-bg' : 'text-pd-muted hover:text-pd-text'
      }`}
    >
      {children}
      {count != null && <span className="ml-1.5 font-numeric opacity-70">{count}</span>}
    </button>
  )
}
