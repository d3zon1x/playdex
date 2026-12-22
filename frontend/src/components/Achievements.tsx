import type { UseQueryResult } from '@tanstack/react-query'
import { apiErrorMessage } from '../lib/api'
import type { Achievement } from '../lib/types'
import { tile, tileTitle } from '../lib/ui'
import { ErrorState } from './ErrorState'
import { CheckIcon } from './icons'

type AchievementsProps = {
  query: UseQueryResult<Achievement[]>
  earnedIds: number[]
  canToggle: boolean
  saving: boolean
  onToggle: (id: number) => void
}

export function Achievements({ query, earnedIds, canToggle, saving, onToggle }: AchievementsProps) {
  const total = query.data?.length ?? 0
  const earnedCount = query.data?.filter((achievement) => earnedIds.includes(achievement.id)).length ?? 0

  return (
    <section className={`${tile} mt-4 flex flex-col gap-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={tileTitle}>Achievements</h2>
        {canToggle && total > 0 && (
          <span className="font-numeric text-sm">
            <span className="text-pd-accent">{earnedCount}</span>
            <span className="text-pd-muted"> / {total} earned</span>
          </span>
        )}
      </div>
      {canToggle && total > 0 && (
        <div className="h-2 overflow-hidden rounded-full bg-pd-raised" aria-hidden="true">
          <div className="h-full rounded-full bg-pd-accent" style={{ width: `${(earnedCount / total) * 100}%` }} />
        </div>
      )}
      {query.isPending && <p className="m-0 text-sm text-pd-muted">Loading achievements…</p>}
      {query.isError && (
        <ErrorState
          message={apiErrorMessage(query.error, 'Could not load achievements.')}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && query.data.length === 0 && <p className="m-0 text-pd-muted">This game has no achievements.</p>}
      {query.isSuccess && query.data.length > 0 && (
        <>
          {!canToggle && (
            <p className="m-0 text-sm text-pd-muted">Add the game to your library to mark the achievements you earn.</p>
          )}
          <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
            {query.data.map((achievement) => {
              const earned = earnedIds.includes(achievement.id)
              return (
                <li key={achievement.id}>
                  <label
                    className={`flex items-center gap-4 rounded-2xl p-3 transition ${
                      earned ? 'bg-pd-raised' : 'bg-pd-bg/60'
                    } ${canToggle && !saving ? 'cursor-pointer hover:bg-pd-raised' : ''}`}
                  >
                    {achievement.image ? (
                      <img src={achievement.image} alt="" loading="lazy" className="size-12 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="size-12 shrink-0 rounded-xl bg-pd-raised" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{achievement.name}</span>
                      {achievement.description && (
                        <span className="mt-0.5 block text-sm text-pd-muted">{achievement.description}</span>
                      )}
                      {achievement.percent != null && (
                        <span className="mt-0.5 block font-numeric text-xs text-pd-muted">
                          {formatPercent(achievement.percent)} of players
                        </span>
                      )}
                    </span>
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={earned}
                      disabled={!canToggle || saving}
                      onChange={() => onToggle(achievement.id)}
                    />
                    <span
                      aria-hidden="true"
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition peer-focus-visible:outline-2 peer-focus-visible:outline-pd-accent ${
                        earned ? 'border-pd-accent bg-pd-accent text-pd-on-accent' : 'border-pd-line-strong'
                      }`}
                    >
                      {earned && <CheckIcon className="size-4" />}
                    </span>
                    <span className="sr-only">Earned</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

function formatPercent(value: number) {
  const rounded = Math.round(value * 10) / 10
  return `${rounded.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`
}
