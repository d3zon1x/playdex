import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Achievements } from '../components/Achievements'
import { ErrorState } from '../components/ErrorState'
import { NotFound } from '../components/NotFound'
import { GameDetailSkeleton } from '../components/Skeleton'
import { StarRating } from '../components/StarRating'
import { useAchievements, useGame } from '../hooks/useGames'
import { useLibraryMembership } from '../hooks/useLibraryMembership'
import { useProfileAge } from '../hooks/useProfileAge'
import { ArrowLeftIcon, CheckIcon, PlusIcon } from '../components/icons'
import { apiErrorMessage, isNotFoundError } from '../lib/api'
import { isLibraryStatus, libraryStatusLabels, libraryStatuses, type LibraryStatus } from '../lib/types'
import { buttonLink, buttonPrimary, buttonSecondary, errorText, selectInline, tile, tileTitle } from '../lib/ui'

const gameNotFound = {
  title: 'Game not found',
  message: 'There is no such game in the catalog. Check the address or search for it on the Discover page.',
}

export function GamePage() {
  const params = useParams()
  const rawgId = Number(params.id)
  const valid = Number.isInteger(rawgId) && rawgId > 0
  const membership = useLibraryMembership()
  const game = useGame(rawgId, valid)
  const { age } = useProfileAge()
  // Hooks go before the early `return`s below, otherwise the rules of hooks break.
  const [addStatus, setAddStatus] = useState<LibraryStatus>('backlog')
  const ageLimit = game.data?.min_age ?? 0
  const ageBlocked = game.isSuccess && age != null && ageLimit > age
  const achievements = useAchievements(rawgId, valid && game.isSuccess && !ageBlocked)

  if (!valid || (game.isError && isNotFoundError(game.error))) {
    return <NotFound {...gameNotFound} />
  }

  if (ageBlocked) {
    return (
      <NotFound
        badge={`${ageLimit}+`}
        title={`Available from age ${ageLimit}`}
        message={
          game.data?.esrb_rating
            ? 'This game is not suitable for your age.'
            : 'This game has no ESRB rating, so we only show it to adults.'
        }
      />
    )
  }

  const entry = membership.byGameId.get(rawgId)
  const inLibrary = entry != null
  const pending = membership.add.isPending && membership.add.variables?.rawgId === rawgId
  const ratingPending = membership.update.isPending && membership.update.variables?.id === entry?.id

  return (
    <section>
      <Link to="/" className={`inline-flex items-center gap-2 ${buttonLink}`}>
        <ArrowLeftIcon />
        Back to catalog
      </Link>

      {game.isPending && <GameDetailSkeleton />}
      {game.isError && (
        <ErrorState
          message={apiErrorMessage(game.error, 'Could not load the game.')}
          retrying={game.isFetching}
          onRetry={() => void game.refetch()}
        />
      )}
      {game.isSuccess && (
        <>
          <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="overflow-hidden rounded-tile bg-pd-surface">
              {game.data.background_image ? (
                <img
                  src={game.data.background_image}
                  alt=""
                  className="aspect-video size-full object-cover lg:aspect-auto lg:min-h-[420px]"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center text-pd-muted lg:h-full">No cover</div>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <div className={`${tile} flex flex-1 flex-col gap-5`}>
                <div className="flex flex-wrap items-center gap-2">
                  {ageLimit > 0 && (
                    <span className="rounded-full bg-pd-raised px-2.5 py-1 text-xs font-semibold">{ageLimit}+</span>
                  )}
                  <span className="text-sm text-pd-muted">
                    {game.data.esrb_rating ? `ESRB: ${game.data.esrb_rating}` : 'No ESRB rating — adults only'}
                  </span>
                </div>
                <h1 className="m-0 text-[clamp(32px,4.5vw,52px)] font-bold leading-[1.02] tracking-[-0.04em]">
                  {game.data.name}
                </h1>
                {game.data.genres.length > 0 && (
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {game.data.genres.map((genre) => (
                      <li key={genre.id} className="rounded-full border border-pd-line px-3 py-1 text-sm">
                        {genre.name}
                      </li>
                    ))}
                  </ul>
                )}
                {game.data.platforms.length > 0 && (
                  <p className="m-0 text-sm text-pd-muted">
                    {game.data.platforms.map((platform) => platform.name).join(' · ')}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4">
                <StatTile label="RAWG" value={game.data.rating == null ? '—' : game.data.rating.toFixed(1)} tone="accent" />
                <StatTile label="Metacritic" value={game.data.metacritic == null ? '—' : String(game.data.metacritic)} tone="accent-2" />
                <StatTile label="Released" value={game.data.released?.slice(0, 4) ?? '—'} />
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <section className={`${tile} flex flex-col gap-4`}>
              <h2 className={tileTitle}>Your library</h2>
              {membership.library.isError ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="m-0 text-pd-muted">Couldn't check your library.</p>
                  <button
                    type="button"
                    className={buttonSecondary}
                    disabled={membership.library.isFetching}
                    onClick={() => void membership.library.refetch()}
                  >
                    Try again
                  </button>
                </div>
              ) : inLibrary ? (
                <>
                  <p className="m-0 inline-flex w-fit items-center gap-2 rounded-full bg-pd-raised px-4 py-2 text-sm">
                    <CheckIcon className="size-4 text-pd-accent" />
                    In your library · {libraryStatusLabels[entry.status]}
                  </p>
                  <div>
                    <p className="mb-2 mt-0 text-sm text-pd-muted">Your rating</p>
                    <StarRating
                      value={entry.user_rating}
                      disabled={ratingPending}
                      onChange={(rating) => membership.update.mutate({ id: entry.id, body: { user_rating: rating } })}
                    />
                    {membership.update.isError && (
                      <p role="alert" className={`mt-2 ${errorText}`}>
                        {apiErrorMessage(membership.update.error, 'Could not save your rating.')}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="add-status" className="sr-only">
                    Library status
                  </label>
                  <select
                    id="add-status"
                    className={selectInline}
                    value={addStatus}
                    disabled={membership.library.isPending || pending}
                    onChange={(event) => {
                      if (isLibraryStatus(event.target.value)) setAddStatus(event.target.value)
                    }}
                  >
                    {libraryStatuses.map((value) => (
                      <option key={value} value={value}>
                        {libraryStatusLabels[value]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={buttonPrimary}
                    disabled={membership.library.isPending || pending}
                    onClick={() => membership.add.mutate({ rawgId, status: addStatus })}
                  >
                    <PlusIcon />
                    {pending ? 'Adding…' : 'Add to library'}
                  </button>
                </div>
              )}
              {membership.add.isError && (
                <p role="alert" className={`m-0 ${errorText}`}>
                  {apiErrorMessage(membership.add.error, 'Could not add the game to your library.')}
                </p>
              )}
            </section>

            <section className={`${tile} flex flex-col gap-3`}>
              <h2 className={tileTitle}>About</h2>
              <p className="m-0 max-w-[68ch] whitespace-pre-line leading-relaxed text-pd-text/90">
                {game.data.description || 'No description.'}
              </p>
            </section>
          </div>

          <Achievements
            query={achievements}
            earnedIds={entry?.earned_achievement_ids ?? []}
            canToggle={entry != null}
            saving={membership.update.isPending && membership.update.variables?.id === entry?.id}
            onToggle={(achievementId) => {
              if (!entry) return
              const earned = entry.earned_achievement_ids ?? []
              const next = earned.includes(achievementId)
                ? earned.filter((id) => id !== achievementId)
                : [...earned, achievementId]
              membership.update.mutate({ id: entry.id, body: { earned_achievement_ids: next } })
            }}
          />
        </>
      )}
    </section>
  )
}

function StatTile({ label, value, tone }: { label: string; value: string; tone?: 'accent' | 'accent-2' }) {
  const look =
    tone === 'accent'
      ? 'bg-pd-accent text-pd-on-accent'
      : tone === 'accent-2'
        ? 'bg-pd-accent-2 text-pd-on-accent'
        : 'bg-pd-surface text-pd-text'
  return (
    <div className={`flex flex-col justify-between gap-3 rounded-tile p-5 ${look}`}>
      <span className="text-sm font-semibold opacity-80">{label}</span>
      <span className="font-numeric text-[clamp(28px,3.5vw,40px)] font-semibold leading-none tracking-tight">
        {value}
      </span>
    </div>
  )
}
