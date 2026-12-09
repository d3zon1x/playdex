import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useLibraryMembership } from '../hooks/useLibraryMembership'
import { useProfileAge } from '../hooks/useProfileAge'
import { apiErrorMessage } from '../lib/api'
import { computeLibraryStats, type LibraryStats, type NamedCount } from '../lib/stats'

/*
 * First page in the new Playdex look („Bento”, English UI — see the Redesign issue).
 * Styling uses the design tokens from index.css (pd-*, font-display, rounded-tile).
 */

const tile = 'rounded-tile bg-pd-surface p-7'
const tileTitle = 'm-0 text-base font-semibold text-pd-muted'

export function StatsPage() {
  const { library, entries } = useLibraryMembership()
  const { age } = useProfileAge()

  // Same rule as the catalog: with a birth date, games above the player's age are left out.
  const allowed = age == null ? entries : entries.filter((entry) => entry.game.min_age <= age)
  const hiddenForAge = entries.length - allowed.length
  const stats = computeLibraryStats(allowed)

  return (
    <section className="font-display text-pd-text">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="m-0 text-[34px] font-bold tracking-tight">Stats</h1>
        <span className="rounded-full bg-pd-accent px-2.5 py-1 text-xs font-semibold text-pd-on-accent">New look</span>
      </div>

      {library.isPending && <StatsSkeleton />}
      {library.isError && (
        <div role="alert" className={`${tile} flex flex-wrap items-center gap-4`}>
          <p className="m-0">{apiErrorMessage(library.error, 'Could not load your library.')}</p>
          <button
            type="button"
            className="rounded-full bg-pd-text px-4 py-2 text-sm font-medium text-pd-bg disabled:opacity-60"
            disabled={library.isFetching}
            onClick={() => void library.refetch()}
          >
            {library.isFetching ? 'Retrying…' : 'Try again'}
          </button>
        </div>
      )}
      {library.isSuccess && stats.total === 0 && <EmptyLibrary hiddenForAge={hiddenForAge} />}
      {library.isSuccess && stats.total > 0 && <StatsTiles stats={stats} />}
      {library.isSuccess && hiddenForAge > 0 && stats.total > 0 && (
        <p className="mt-4 text-sm text-pd-muted">
          {plural(hiddenForAge, 'game')} from your library {hiddenForAge === 1 ? 'is' : 'are'} not counted because of
          your age.
        </p>
      )}
    </section>
  )
}

function StatsTiles({ stats }: { stats: LibraryStats }) {
  const favorite = stats.genres[0]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <section className="flex min-h-80 flex-[1_1_360px] flex-col justify-between gap-4 rounded-tile bg-pd-accent p-7 text-pd-on-accent">
          <h2 className="m-0 text-base font-semibold">Games in your library</h2>
          <span className="text-[150px] font-bold leading-[0.85] tracking-[-0.06em]">{stats.total}</span>
          <div className="flex flex-wrap gap-2 text-[13px] font-medium">
            <Chip>{stats.byStatus.backlog} backlog</Chip>
            <Chip>{stats.byStatus.playing} playing</Chip>
            <Chip>{stats.byStatus.completed} completed</Chip>
          </div>
        </section>

        <section className={`${tile} flex min-h-80 flex-[1_1_380px] flex-col gap-5`}>
          <h2 className={tileTitle}>Progress</h2>
          <StatusDonut stats={stats} />
        </section>

        <section className="flex min-h-80 flex-[1_1_260px] flex-col justify-between gap-4 rounded-tile bg-pd-accent-2 p-7 text-pd-on-accent">
          <h2 className="m-0 text-base font-semibold">Average rating</h2>
          <span className="text-[110px] font-bold leading-[0.85] tracking-[-0.06em]">
            {stats.averageRating == null ? '—' : stats.averageRating.toFixed(1)}
          </span>
          <div className="flex flex-col gap-2">
            {stats.averageRating != null && <Stars value={stats.averageRating} />}
            <span className="text-[13px] font-medium">
              {stats.ratedCount ? `${plural(stats.ratedCount, 'rated game')}` : 'Rate games in your library to see it.'}
            </span>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap gap-4">
        <section className={`${tile} flex min-w-0 flex-[2_1_420px] flex-col gap-5`}>
          <h2 className={tileTitle}>Your ratings</h2>
          <RatingColumns histogram={stats.ratingHistogram} />
        </section>

        <section className={`${tile} flex flex-[1_1_260px] flex-col justify-between gap-4`}>
          <h2 className={tileTitle}>Favorite genre</h2>
          <span className="break-words text-[clamp(48px,7vw,96px)] font-bold leading-[0.9] tracking-[-0.05em] text-pd-accent">
            {favorite?.name ?? '—'}
          </span>
          <span className="text-sm text-pd-muted">
            {favorite ? `${favorite.count} of ${plural(stats.total, 'game')}` : 'Your games have no genres yet.'}
          </span>
        </section>

        <section className={`${tile} flex flex-[1_1_300px] flex-col gap-4`}>
          <h2 className={tileTitle}>Platforms</h2>
          <PlatformTiles platforms={stats.platforms.slice(0, 6)} />
        </section>
      </div>

      {stats.genres.length > 0 && (
        <section className={`${tile} flex flex-col gap-[18px]`}>
          <h2 className={tileTitle}>Genres</h2>
          <GenreChips genres={stats.genres.slice(0, 8)} />
        </section>
      )}
    </div>
  )
}

function StatusDonut({ stats }: { stats: LibraryStats }) {
  const { backlog, playing, completed } = stats.byStatus
  const completedEnd = (completed / stats.total) * 100
  const playingEnd = completedEnd + (playing / stats.total) * 100
  const ring: CSSProperties = {
    background: `conic-gradient(var(--color-pd-accent) 0 ${completedEnd}%, var(--color-pd-muted) ${completedEnd}% ${playingEnd}%, var(--color-pd-line) ${playingEnd}% 100%)`,
  }
  return (
    <div className="flex flex-wrap items-center gap-7">
      <div
        role="img"
        aria-label={`${completed} completed, ${playing} playing, ${backlog} in backlog`}
        className="flex size-[200px] items-center justify-center rounded-full"
        style={ring}
      >
        <div className="flex size-[136px] flex-col items-center justify-center rounded-full bg-pd-surface">
          <span className="font-numeric text-[38px] font-semibold tracking-tight">{stats.completedPercent}%</span>
          <span className="text-[13px] text-pd-muted">completed</span>
        </div>
      </div>
      <div className="flex flex-col gap-3.5 text-sm">
        <LegendRow swatch="bg-pd-accent" count={completed} label="Completed" />
        <LegendRow swatch="bg-pd-muted" count={playing} label="Playing" />
        <LegendRow swatch="bg-pd-line ring-1 ring-inset ring-pd-line-strong" count={backlog} label="Backlog" />
      </div>
    </div>
  )
}

function LegendRow({ swatch, count, label }: { swatch: string; count: number; label: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`size-3 rounded ${swatch}`} />
      <span className="w-8 font-numeric text-[22px]">{count}</span>
      {label}
    </span>
  )
}

function RatingColumns({ histogram }: { histogram: LibraryStats['ratingHistogram'] }) {
  const max = Math.max(1, ...histogram)
  const BAR_AREA = 154 // px, the tallest bar
  return (
    <div>
      <div className="flex h-[190px] items-end gap-3.5">
        {histogram.map((count, index) => (
          <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span className={`font-numeric text-sm ${count ? 'text-pd-text' : 'text-pd-muted'}`}>{count}</span>
            <div
              className={`w-full rounded-[10px] ${index === 4 ? 'bg-pd-accent' : count ? 'bg-pd-muted' : 'bg-pd-line'}`}
              style={{ height: Math.max(4, Math.round((count / max) * BAR_AREA)) }}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-3.5 font-numeric text-[13px] text-pd-muted">
        {histogram.map((_, index) => (
          <span key={index} className="flex-1 text-center">
            {index + 1}★
          </span>
        ))}
      </div>
    </div>
  )
}

function PlatformTiles({ platforms }: { platforms: NamedCount[] }) {
  if (platforms.length === 0) return <p className="m-0 text-sm text-pd-muted">No platform data yet.</p>
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
      {platforms.map((platform, index) => (
        <div
          key={platform.name}
          className={`flex flex-col gap-0.5 rounded-chip p-3.5 ${index === 0 ? 'bg-pd-accent text-pd-on-accent' : 'bg-pd-raised'}`}
        >
          <span className="font-numeric text-[28px] font-semibold">{platform.count}</span>
          <span className={`truncate text-[13px] ${index === 0 ? 'font-medium' : 'text-pd-muted'}`}>{platform.name}</span>
        </div>
      ))}
    </div>
  )
}

// The bigger the genre's share, the bigger its chip.
const chipSizes = ['px-[22px] py-3 text-[26px]', 'px-5 py-[11px] text-[23px]', 'px-[18px] py-[9px] text-xl', 'px-4 py-2 text-lg']

function GenreChips({ genres }: { genres: NamedCount[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-2.5 p-0">
      {genres.map((genre, index) => {
        const size = chipSizes[index] ?? 'px-3.5 py-1.5 text-[15px]'
        const look =
          index === 0
            ? 'bg-pd-accent text-pd-on-accent font-bold'
            : index === 1
              ? 'bg-pd-accent-2 text-pd-on-accent font-bold'
              : 'border-[1.5px] border-pd-line-strong font-semibold'
        return (
          <li key={genre.name} className={`rounded-full ${size} ${look}`}>
            {genre.name}{' '}
            <span className={`font-numeric ${index > 1 ? 'text-pd-muted' : ''}`}>{genre.count}</span>
          </li>
        )
      })}
    </ul>
  )
}

function Stars({ value }: { value: number }) {
  const filled = Math.round(value)
  return (
    <div className="flex gap-1" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            fill={star <= filled ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
          />
        </svg>
      ))}
    </div>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-pd-bg px-3 py-1.5 text-pd-text">{children}</span>
}

function EmptyLibrary({ hiddenForAge }: { hiddenForAge: number }) {
  return (
    <div className="flex min-h-80 flex-col items-start justify-between gap-6 rounded-tile bg-pd-accent p-7 text-pd-on-accent">
      <h2 className="m-0 text-base font-semibold">Games in your library</h2>
      <span className="text-[150px] font-bold leading-[0.85] tracking-[-0.06em]">0</span>
      <div className="flex flex-wrap items-center gap-4">
        <p className="m-0 max-w-md text-sm font-medium">
          {hiddenForAge > 0
            ? 'Every game in your library is above your age, so there is nothing to count yet.'
            : 'Add games from the catalog and your stats will show up here.'}
        </p>
        <Link to="/" className="rounded-full bg-pd-bg px-4 py-2 text-sm font-medium text-pd-text hover:opacity-90">
          Discover games
        </Link>
      </div>
    </div>
  )
}

function StatsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading stats…</span>
      {[0, 1].map((row) => (
        <div key={row} className="flex flex-wrap gap-4">
          {[0, 1, 2].map((cell) => (
            <div key={cell} aria-hidden="true" className="h-80 flex-[1_1_300px] animate-pulse rounded-tile bg-pd-surface" />
          ))}
        </div>
      ))}
    </div>
  )
}

function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}
