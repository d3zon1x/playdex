import { Link } from 'react-router-dom'
import { buttonPrimary, buttonSecondary } from '../lib/ui'

type NotFoundProps = {
  title?: string
  message?: string
  /** The big label on top; "404" by default, e.g. "17+" for an age-restricted game. */
  badge?: string
}

export function NotFound({
  title = 'Page not found',
  message = 'This page does not exist or has been moved.',
  badge = '404',
}: NotFoundProps) {
  return (
    <section className="flex min-h-[60vh] flex-col items-start justify-center gap-5 py-10">
      <span className="text-[clamp(96px,18vw,180px)] font-bold leading-[0.85] tracking-[-0.06em] text-pd-accent">
        {badge}
      </span>
      <h1 className="m-0 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      <p className="m-0 max-w-md text-pd-muted">{message}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <Link to="/" className={buttonPrimary}>
          Discover games
        </Link>
        <Link to="/library" className={buttonSecondary}>
          My library
        </Link>
      </div>
    </section>
  )
}
