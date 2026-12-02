import type { UseQueryResult } from '@tanstack/react-query'
import { ErrorState } from './ErrorState'
import { apiErrorMessage } from '../lib/api'
import type { Achievement } from '../lib/types'

type AchievementsProps = {
  query: UseQueryResult<Achievement[]>
  earnedIds: number[]
  canToggle: boolean
  saving: boolean
  onToggle: (id: number) => void
}

export function Achievements({ query, earnedIds, canToggle, saving, onToggle }: AchievementsProps) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-medium">Osiągnięcia</h2>
      {query.isPending && <p className="mt-3 text-sm text-slate-400">Ładowanie osiągnięć…</p>}
      {query.isError && (
        <ErrorState
          message={apiErrorMessage(query.error, 'Nie udało się pobrać osiągnięć.')}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && query.data.length === 0 && (
        <p className="mt-3 text-slate-300">Ta gra nie ma osiągnięć.</p>
      )}
      {query.isSuccess && query.data.length > 0 && (
        <>
          {!canToggle && (
            <p className="mt-2 text-sm text-slate-400">
              Dodaj grę do biblioteki, aby zaznaczać zdobyte osiągnięcia.
            </p>
          )}
          <ul className="mt-4 space-y-3">
            {query.data.map((achievement) => {
              const earned = earnedIds.includes(achievement.id)
              return (
                <li
                  key={achievement.id}
                  className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-4"
                >
                  {achievement.image ? (
                    <img src={achievement.image} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs text-slate-500">
                      Brak
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{achievement.name}</p>
                    {achievement.description && (
                      <p className="mt-1 text-sm text-slate-300">{achievement.description}</p>
                    )}
                    {achievement.percent != null && (
                      <p className="mt-1 text-sm text-slate-400">
                        {formatPercent(achievement.percent)} graczy
                      </p>
                    )}
                  </div>
                  <label className="flex shrink-0 items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-white"
                      checked={earned}
                      disabled={!canToggle || saving}
                      onChange={() => onToggle(achievement.id)}
                    />
                    Zdobyte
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
  return `${rounded.toLocaleString('pl-PL', { maximumFractionDigits: 1 })}%`
}
