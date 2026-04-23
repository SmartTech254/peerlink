import { clsx } from 'clsx'

type Props = {
  value: number
  onChange?: (value: number) => void
  readOnly?: boolean
  className?: string
  size?: 'sm' | 'md' | 'lg'
  /** Use on dark/gradient headers: lighter empty stars, brighter filled stars. */
  forDarkBackground?: boolean
}

/** Per-star size; the row uses gap only — do not set a fixed box on the whole group or all 5 stars collapse. */
const starSize = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' } as const
const rowGap = { sm: 'gap-0.5', md: 'gap-0.5', lg: 'gap-1' } as const

/**
 * 1–5 stars. If `onChange` is set, stars are buttons; otherwise read-only.
 */
export function StarRating({ value, onChange, readOnly, className, size = 'md', forDarkBackground }: Props) {
  const interactive = Boolean(onChange) && !readOnly
  const v = interactive
    ? Math.min(5, Math.max(1, Math.round(value || 1)))
    : Math.min(5, Math.max(0, Math.round(value)))

  const dim = starSize[size]

  return (
    <div
      className={clsx('inline-flex items-center', rowGap[size], className)}
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={readOnly ? `Rating ${v} of 5` : 'Choose a rating from 1 to 5 stars'}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= v
        if (interactive) {
          return (
            <button
              key={n}
              type="button"
              className={clsx(
                dim,
                'inline-flex shrink-0 items-center justify-center rounded p-0.5 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-400/50',
              )}
              onClick={() => onChange?.(n)}
              aria-label={`${n} of 5 stars`}
            >
              <StarGlyph filled={active} forDarkBackground={forDarkBackground} className="h-full w-full" />
            </button>
          )
        }
        return (
          <span key={n} className={clsx(dim, 'inline-flex shrink-0 items-center justify-center')}>
            <StarGlyph filled={active} forDarkBackground={forDarkBackground} className="h-full w-full" />
          </span>
        )
      })}
    </div>
  )
}

function StarGlyph({
  filled,
  forDarkBackground,
  className,
}: {
  filled: boolean
  forDarkBackground?: boolean
  className?: string
}) {
  const fill = filled
    ? forDarkBackground
      ? 'text-amber-300'
      : 'text-amber-400'
    : forDarkBackground
      ? 'text-white/35'
      : 'text-slate-200'
  return (
    <svg viewBox="0 0 24 24" className={clsx('shrink-0', className, fill)} fill="currentColor" aria-hidden>
      <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </svg>
  )
}
