import type { ReactNode } from 'react'
import { gameOrderings } from '../hooks/useGameFilters'
import { useGenres, usePlatforms } from '../hooks/useGames'
import { yearRangeError } from '../lib/filters'
import type { FilterOption, GameFilters as Filters, GameOrdering } from '../lib/types'
import { buttonLink, errorText, fieldLabel, select as selectClass, selectInvalid } from '../lib/ui'

type GameFiltersProps = {
  filters: Filters
  activeCount: number
  onChange: (patch: Partial<Filters>) => void
  onClear: () => void
}

const currentYear = new Date().getFullYear()
const years = Array.from({ length: currentYear + 1 - 1980 + 1 }, (_, index) => currentYear + 1 - index)

export function GameFilters({ filters, activeCount, onChange, onClear }: GameFiltersProps) {
  const genres = useGenres()
  const platforms = usePlatforms()
  const rangeError = yearRangeError(filters.yearFrom, filters.yearTo)
  const yearClass = rangeError ? selectInvalid : selectClass

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 rounded-tile bg-pd-surface p-4 sm:p-5 lg:grid-cols-5">
      <OptionSelect
        id="filter-genre"
        label="Genre"
        value={filters.genre}
        options={genres.data}
        loading={genres.isPending}
        failed={genres.isError}
        onChange={(genre) => onChange({ genre })}
      />
      <OptionSelect
        id="filter-platform"
        label="Platform"
        value={filters.platform}
        options={platforms.data}
        loading={platforms.isPending}
        failed={platforms.isError}
        onChange={(platform) => onChange({ platform })}
      />
      <Field id="filter-year-from" label="From year">
        <select
          id="filter-year-from"
          className={yearClass}
          value={filters.yearFrom ?? ''}
          aria-invalid={rangeError ? true : undefined}
          aria-describedby={rangeError ? 'filter-year-error' : undefined}
          onChange={(event) => onChange({ yearFrom: toNumber(event.target.value) })}
        >
          <option value="">Any</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </Field>
      <Field id="filter-year-to" label="To year">
        <select
          id="filter-year-to"
          className={yearClass}
          value={filters.yearTo ?? ''}
          aria-invalid={rangeError ? true : undefined}
          aria-describedby={rangeError ? 'filter-year-error' : undefined}
          onChange={(event) => onChange({ yearTo: toNumber(event.target.value) })}
        >
          <option value="">Any</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </Field>
      <Field id="filter-ordering" label="Sort by">
        <select
          id="filter-ordering"
          className={selectClass}
          value={filters.ordering}
          onChange={(event) => onChange({ ordering: event.target.value as GameOrdering })}
        >
          {gameOrderings.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      {rangeError && (
        <p id="filter-year-error" role="alert" className={`m-0 col-span-2 lg:col-span-5 ${errorText}`}>
          {rangeError} Change the years to see games.
        </p>
      )}
      {activeCount > 0 && (
        <div className="col-span-2 lg:col-span-5">
          <button type="button" onClick={onClear} className={buttonLink}>
            Clear filters ({activeCount})
          </button>
        </div>
      )}
    </div>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={fieldLabel}>
        {label}
      </label>
      {children}
    </div>
  )
}

function OptionSelect({
  id,
  label,
  value,
  options,
  loading,
  failed,
  onChange,
}: {
  id: string
  label: string
  value: number | null
  options: FilterOption[] | undefined
  loading: boolean
  failed: boolean
  onChange: (value: number | null) => void
}) {
  const placeholder = loading ? 'Loading…' : failed ? 'Unavailable' : 'All'
  return (
    <Field id={id} label={label}>
      <select
        id={id}
        className={selectClass}
        value={value ?? ''}
        disabled={!options}
        onChange={(event) => onChange(toNumber(event.target.value))}
      >
        <option value="">{placeholder}</option>
        {options?.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </Field>
  )
}

function toNumber(value: string) {
  return value ? Number(value) : null
}
