import { useHealth } from '../hooks/useHealth'

/** Shown while the backend runs with RAWG_MOCK=true (no RAWG key, or RAWG is down). */
export function MockCatalogBanner() {
  const health = useHealth()
  if (health.data?.catalog !== 'mock') return null

  return (
    <div role="status" className="mx-auto max-w-6xl px-4 sm:px-6">
      <p className="m-0 rounded-2xl bg-pd-accent-2 px-5 py-3 text-sm text-pd-on-accent">
        <strong className="font-semibold">Sample data.</strong> The catalog runs without the RAWG API and shows a
        built-in list of 50 popular games. Search and filters work within that list, and ratings and dates are
        approximate.
      </p>
    </div>
  )
}
