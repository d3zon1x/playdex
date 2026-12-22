import { buttonSecondary } from '../lib/ui'

type ErrorStateProps = {
  message: string
  onRetry: () => void
  retrying?: boolean
}

/** Error message with a "try again" button (wired to TanStack Query's `refetch`). */
export function ErrorState({ message, onRetry, retrying = false }: ErrorStateProps) {
  return (
    <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-pd-surface px-5 py-4">
      <p className="m-0 text-pd-text">{message}</p>
      <button type="button" className={buttonSecondary} disabled={retrying} onClick={onRetry}>
        {retrying ? 'Retrying…' : 'Try again'}
      </button>
    </div>
  )
}
