import { NavLink, Outlet } from 'react-router-dom'
import { useProfileAge } from '../hooks/useProfileAge'
import { MockCatalogBanner } from './MockCatalogBanner'

function linkClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
}

export function Layout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <NavLink to="/" className="text-lg font-semibold tracking-tight">
            Playdex
          </NavLink>
          <div className="flex flex-wrap items-center gap-6">
            <BirthDateField />
            <nav className="flex gap-6 text-sm">
              <NavLink to="/" end className={linkClass}>
                Odkrywaj
              </NavLink>
              <NavLink to="/library" className={linkClass}>
                Biblioteka
              </NavLink>
              <NavLink to="/stats" className={linkClass}>
                Stats
              </NavLink>
            </nav>
          </div>
        </div>
      </header>
      <MockCatalogBanner />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  )
}

function BirthDateField() {
  const { birthDate, setBirthDate } = useProfileAge()
  const today = new Date().toISOString().slice(0, 10)

  return (
    <label className="flex items-center gap-2 text-sm text-slate-400" htmlFor="birth-date">
      Data urodzenia
      <input
        id="birth-date"
        type="date"
        value={birthDate ?? ''}
        max={today}
        onChange={(event) => setBirthDate(event.target.value || null)}
        className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-slate-100 [color-scheme:dark]"
      />
    </label>
  )
}
