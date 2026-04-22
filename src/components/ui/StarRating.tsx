import { clsx } from 'clsx'

type Props = {
  value: number
  onChange?: (value: number) => void
  readOnly?: boolean
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

const sizeClass = { sm: 'h-4 w-4 gap-0.5', md: 'h-6 w-6 gap-0.5', lg: 'h-8 w-8 gap-1' } as const

/**
 * 1–5 stars. If `onChange` is set, stars are buttons; otherwise read-only.
 */
export function StarRating({ value, onChange, readOnly, className, size = 'md' }: Props) {
  const interactive = Boolean(onChange) && !readOnly
  const v = interactive
    ? Math.min(5, Math.max(1, Math.round(value || 1)))
    : Math.min(5, Math.max(0, Math.round(value)))

  return (
    <div className={clsx('inline-flex items-center', sizeClass[size], className)} role={interactive ? 'radiogroup' : 'img'} aria-label={readOnly ? `Rating ${v} of 5` : 'Choose a rating'}>
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= v
        if (interactive) {
          return (
            <button
              key={n}
              type="button"
              className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-400/50"
              onClick={() => onChange?.(n)}
              aria-pressed={n === v}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
            >
              <StarGlyph filled={active} className="h-full w-full" />
            </button>
          )
        }
        return <StarGlyph key={n} filled={active} className="h-full w-full" />
      })}
    </div>
  )
}

function StarGlyph({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={clsx('shrink-0', className, filled ? 'text-amber-400' : 'text-slate-200')} fill="currentColor" aria-hidden>
      <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </svg>
  )
}
