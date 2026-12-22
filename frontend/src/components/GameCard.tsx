import { Link } from 'react-router-dom'
import type { GameSummary } from '../lib/types'
import { CheckIcon, PlusIcon, StarIcon } from './icons'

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

  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] bg-pd-surface">
      <Link to={`/games/${game.id}`} tabIndex={-1} aria-hidden="true" className="relative block aspect-[16/10] overflow-hidden bg-pd-raised">
        {game.background_image ? (
          <img
            src={game.background_image}
            alt=""
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-sm text-pd-muted">No cover</span>
        )}
        {game.min_age > 0 && (
          <span
            title={game.esrb_rating ? `ESRB: ${game.esrb_rating}` : 'No ESRB rating — adults only'}
            className="absolute left-3 top-3 rounded-full bg-pd-bg/85 px-2.5 py-1 text-xs font-semibold"
          >
            {game.min_age}+
          </span>
        )}
        {game.metacritic != null && (
          <span
            title="Metacritic"
            className="absolute right-3 top-3 rounded-lg bg-pd-accent px-2 py-1 font-numeric text-xs font-semibold text-pd-on-accent"
          >
            {game.metacritic}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <Link
            to={`/games/${game.id}`}
            className="line-clamp-2 text-[17px] font-semibold leading-snug transition hover:text-pd-accent"
          >
            {game.name}
          </Link>
          <p className="mt-1 text-sm text-pd-muted">{meta || 'Release date unknown'}</p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-numeric text-sm" title="RAWG rating">
            <StarIcon className="size-4 text-pd-accent" />
            {game.rating == null ? '—' : game.rating.toFixed(1)}
          </span>
          {libraryUnavailable ? (
            <span className="text-xs text-pd-muted">Couldn't check your library</span>
          ) : inLibrary ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pd-raised px-3 py-1.5 text-sm text-pd-muted">
              <CheckIcon />
              In library
            </span>
          ) : (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-pd-accent px-3.5 py-1.5 text-sm font-semibold text-pd-on-accent transition hover:brightness-110 disabled:opacity-50"
              disabled={disabled || pending}
              onClick={() => onAdd(game.id)}
              aria-label={`Add ${game.name} to library`}
            >
              <PlusIcon />
              {pending ? 'Adding…' : 'Add'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
