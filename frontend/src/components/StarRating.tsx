import { buttonLink } from '../lib/ui'
import { StarIcon } from './icons'

type StarRatingProps = {
  value: number | null
  disabled?: boolean
  onChange: (rating: number | null) => void
}

const stars = [1, 2, 3, 4, 5]

export function StarRating({ value, disabled = false, onChange }: StarRatingProps) {
  return (
    <div className="inline-flex flex-wrap items-center gap-3">
      <div className="inline-flex gap-1" role="radiogroup" aria-label="Rating from 1 to 5">
        {stars.map((star) => {
          const filled = value != null && star <= value
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} of 5`}
              disabled={disabled}
              onClick={() => onChange(star)}
              className={`rounded-md p-0.5 transition disabled:opacity-50 ${
                // Empty stars use pd-muted: the darker pd-line-strong is only ~2:1 on a tile (WCAG wants 3:1).
                filled ? 'text-pd-accent' : 'text-pd-muted hover:text-pd-accent'
              }`}
            >
              <StarIcon className="size-7" filled={filled} />
            </button>
          )
        })}
      </div>
      <button type="button" className={buttonLink} disabled={disabled || value == null} onClick={() => onChange(null)}>
        Clear rating
      </button>
    </div>
  )
}
