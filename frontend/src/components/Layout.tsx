import { NavLink, Outlet } from 'react-router-dom'
import { AgePrompt } from './AgePrompt'
import { MockCatalogBanner } from './MockCatalogBanner'

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-full px-4 py-2 transition ${
    isActive ? 'bg-pd-text font-medium text-pd-bg' : 'text-pd-muted hover:text-pd-text'
  }`
}

export function Layout() {
  return (
    <div className="min-h-screen bg-pd-bg font-display text-pd-text">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5 text-[17px] font-bold tracking-tight">
          <span aria-hidden="true" className="size-[22px] rounded-[7px] bg-pd-accent" />
          playdex
        </NavLink>
        <nav aria-label="Main" className="flex gap-1 rounded-full bg-pd-surface p-1 text-sm">
          <NavLink to="/" end className={navClass}>
            Discover
          </NavLink>
          <NavLink to="/library" className={navClass}>
            Library
          </NavLink>
          <NavLink to="/stats" className={navClass}>
            Stats
          </NavLink>
        </nav>
      </header>
      <MockCatalogBanner />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6">
        <Outlet />
      </main>
      <AgePrompt />
    </div>
  )
}
