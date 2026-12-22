/** Placeholder blocks shown while data is loading. Purely visual, hidden from screen readers. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-pd-raised ${className}`} />
}

/** Same shape as `GameCard`, so the grid does not jump when the data arrives. */
export function GameCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col overflow-hidden rounded-[22px] bg-pd-surface">
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="mt-3 flex items-center justify-between">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      </div>
    </div>
  )
}

export function GameGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div role="status" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Loading games…</span>
      {Array.from({ length: count }, (_, index) => (
        <GameCardSkeleton key={index} />
      ))}
    </div>
  )
}

/** Same layout as the top of `GamePage`. */
export function GameDetailSkeleton() {
  return (
    <div role="status" className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <span className="sr-only">Loading the game…</span>
      <Skeleton className="aspect-video w-full rounded-tile lg:aspect-auto lg:min-h-[420px]" />
      <div className="flex flex-col gap-4">
        <div className="flex flex-1 flex-col gap-4 rounded-tile bg-pd-surface p-7" aria-hidden="true">
          <Skeleton className="h-5 w-28 rounded-full" />
          <Skeleton className="h-12 w-4/5" />
          <div className="flex gap-2">
            <Skeleton className="h-7 w-20 rounded-full" />
            <Skeleton className="h-7 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-28 rounded-tile" />
          <Skeleton className="h-28 rounded-tile" />
          <Skeleton className="h-28 rounded-tile" />
        </div>
      </div>
    </div>
  )
}

/** Same shape as one row of the library list. */
export function LibraryListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Loading your library…</span>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            aria-hidden="true"
            className="flex flex-col gap-4 rounded-tile bg-pd-surface p-4 sm:flex-row sm:items-center"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-2xl sm:w-48" />
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-1/4" />
              <div className="flex gap-3">
                <Skeleton className="h-10 w-32 rounded-full" />
                <Skeleton className="h-8 w-40" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
