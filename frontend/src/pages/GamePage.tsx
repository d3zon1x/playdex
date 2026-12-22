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
import { apiErrorMessage, isNotFoundError } from '../lib/api'
import { isLibraryStatus, libraryStatusLabels, libraryStatuses, type LibraryStatus } from '../lib/types'

const gameNotFound = {
  title: 'Nie znaleziono gry',
  message: 'Nie ma takiej gry w katalogu. Sprawdź adres albo wyszukaj ją na stronie głównej.',
}

export function GamePage() {
  const params = useParams()
  const rawgId = Number(params.id)
  const valid = Number.isInteger(rawgId) && rawgId > 0
  const membership = useLibraryMembership()
  const game = useGame(rawgId, valid)
  const { age } = useProfileAge()
  // Hooki przed wczesnym `return` niżej — inaczej złamiemy zasady hooków.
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
        title={`Gra dostępna od ${ageLimit} lat`}
        message={
          game.data?.esrb_rating
            ? 'Ta gra nie jest odpowiednia dla Twojego wieku.'
            : 'Ta gra nie ma klasyfikacji wiekowej ESRB, więc pokazujemy ją tylko dorosłym.'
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
      <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">
        Wróć do katalogu
      </Link>

      {game.isPending && <GameDetailSkeleton />}
      {game.isError && (
        <ErrorState
          message={apiErrorMessage(game.error, 'Nie udało się pobrać gry.')}
          retrying={game.isFetching}
          onRetry={() => void game.refetch()}
        />
      )}
      {game.isSuccess && (
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
          {game.data.background_image ? (
            <img
              src={game.data.background_image}
              alt=""
              className="aspect-video w-full rounded-2xl object-cover"
            />
          ) : (
            <div className="flex aspect-video items-center justify-center rounded-2xl bg-slate-900 text-slate-500">
              Brak okładki
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-4xl font-semibold tracking-tight">{game.data.name}</h1>
              {ageLimit > 0 && (
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-sm text-slate-100">{ageLimit}+</span>
              )}
            </div>
            <p className="mt-3 text-slate-300">
              {game.data.released ?? 'Data wydania nieznana'}
              {game.data.rating == null ? '' : ` · RAWG ${game.data.rating.toFixed(1)}`}
              {game.data.metacritic == null ? '' : ` · Metacritic ${game.data.metacritic}`}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {game.data.esrb_rating
                ? `Klasyfikacja wiekowa ESRB: ${game.data.esrb_rating}`
                : 'Brak klasyfikacji wiekowej ESRB — gra dostępna tylko dla dorosłych.'}
            </p>
            {game.data.genres.length > 0 && (
              <p className="mt-4 text-sm text-slate-300">
                {game.data.genres.map((genre) => genre.name).join(', ')}
              </p>
            )}
            {game.data.platforms.length > 0 && (
              <p className="mt-2 text-sm text-slate-400">
                {game.data.platforms.map((platform) => platform.name).join(', ')}
              </p>
            )}
            {membership.library.isError ? (
              <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
                <p className="text-slate-400">Nie udało się sprawdzić biblioteki.</p>
                <button
                  type="button"
                  className="rounded-full border border-white/15 px-3 py-1.5 hover:bg-white/10 disabled:text-slate-500"
                  disabled={membership.library.isFetching}
                  onClick={() => void membership.library.refetch()}
                >
                  Spróbuj ponownie
                </button>
              </div>
            ) : inLibrary ? (
              <p className="mt-6 inline-flex rounded-full bg-white/10 px-4 py-2 text-sm text-slate-200">
                W bibliotece · {libraryStatusLabels[entry.status]}
              </p>
            ) : (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <label htmlFor="add-status" className="sr-only">
                  Status w bibliotece
                </label>
                <select
                  id="add-status"
                  className="rounded-full border border-white/15 bg-slate-900 px-3 py-2 text-sm text-slate-100 disabled:text-slate-500"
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
                  className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-950 hover:bg-slate-200 disabled:cursor-default disabled:bg-white/20 disabled:text-slate-300"
                  disabled={membership.library.isPending || pending}
                  onClick={() => membership.add.mutate({ rawgId, status: addStatus })}
                >
                  {pending ? 'Dodawanie…' : 'Dodaj do biblioteki'}
                </button>
              </div>
            )}
            {membership.add.isError && (
              <p className="mt-3 text-sm text-rose-300">
                {apiErrorMessage(membership.add.error, 'Nie udało się dodać gry do biblioteki.')}
              </p>
            )}
            {entry && (
              <div className="mt-4">
                <p className="mb-1 text-sm text-slate-400">Twoja ocena</p>
                <StarRating
                  value={entry.user_rating}
                  disabled={ratingPending}
                  onChange={(rating) => membership.update.mutate({ id: entry.id, body: { user_rating: rating } })}
                />
                {membership.update.isError && (
                  <p className="mt-2 text-sm text-rose-300">
                    {apiErrorMessage(membership.update.error, 'Nie udało się zapisać oceny.')}
                  </p>
                )}
              </div>
            )}
            <p className="mt-6 max-w-3xl whitespace-pre-line leading-relaxed text-slate-300">
              {game.data.description || 'Brak opisu.'}
            </p>
          </div>
        </div>
      )}
      {game.isSuccess && (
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
      )}
    </section>
  )
}
