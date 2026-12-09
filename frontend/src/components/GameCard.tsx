import { Link } from 'react-router-dom'
import type { GameSummary } from '../lib/types'

type GameCardProps = {
  game: GameSummary
  inLibrary: boolean
  disabled: boolean
  pending: boolean
  /** The library request failed, so we don't know whether the game is already in it. */
  libraryUnavailable?: boolean
  onAdd: (rawgId: number) => void
}

export function GameCard({ game, inLibrary, disabled, pending, libraryUnavailable = false, onAdd }: GameCardProps) {
  const year = game.released?.slice(0, 4)
  const meta = [year, game.genres.slice(0, 2).map((genre) => genre.name).join(', ')]
    .filter(Boolean)
    .join(' · ')
  const ageLabel = game.min_age

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5">
      <div className="relative">
        <Link to={`/games/${game.id}`} className="block">
          {game.background_image ? (
            <img src={game.background_image} alt="" className="h-44 w-full object-cover" />
          ) : (
            <div className="flex h-44 items-center justify-center bg-slate-900 text-sm text-slate-500">
              Brak okładki
            </div>
          )}
        </Link>
        {ageLabel > 0 && (
          <span
            title={game.esrb_rating ? `ESRB: ${game.esrb_rating}` : 'Brak klasyfikacji ESRB — tylko dla dorosłych'}
            className="absolute right-3 top-3 rounded-full bg-slate-950/80 px-2 py-0.5 text-xs font-medium text-white"
          >
            {ageLabel}+
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/games/${game.id}`} className="font-medium hover:text-white">
          {game.name}
        </Link>
        <p className="mt-1 text-sm text-slate-400">{meta || 'Brak daty wydania'}</p>
        <p className="mt-2 text-sm text-slate-300">
          Ocena RAWG: {game.rating == null ? '—' : game.rating.toFixed(1)}
          {game.metacritic == null ? '' : ` · Metacritic ${game.metacritic}`}
        </p>
        {libraryUnavailable ? (
          <p className="mt-4 text-sm text-slate-500">Nie udało się sprawdzić biblioteki</p>
        ) : (
          <button
            type="button"
            className="mt-4 rounded-full border border-white/15 px-3 py-1.5 text-sm text-slate-100 hover:bg-white/10 disabled:cursor-default disabled:text-slate-500 disabled:hover:bg-transparent"
            disabled={disabled || pending || inLibrary}
            onClick={() => onAdd(game.id)}
          >
            {inLibrary ? 'W bibliotece' : pending ? 'Dodawanie…' : 'Dodaj do biblioteki'}
          </button>
        )}
      </div>
    </article>
  )
}