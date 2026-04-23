import { clsx } from 'clsx'
import type { ReactNode } from 'react'

type Theme = 'light' | 'dark'

const shell = {
  light: 'pb-10 pt-2',
  dark: 'pb-10 pt-0',
} as const

export function AdminPageLayout({ children, theme = 'light' }: { children: ReactNode; theme?: Theme }) {
  return <div className={shell[theme]}>{children}</div>
}

export function AdminPageHeader({ title, description, theme = 'light' }: { title: string; description: string; theme?: Theme }) {
  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center gap-2 gap-y-1">
        <h1
          className={clsx('text-2xl font-semibold tracking-tight', theme === 'dark' ? 'text-white' : 'text-slate-900')}
        >
          {title}
        </h1>
        <span
          className={clsx(
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1',
            theme === 'dark'
              ? 'bg-amber-500/20 text-amber-100 ring-amber-500/40'
              : 'bg-amber-100 text-amber-950 ring-amber-200/90',
          )}
          title="Administrator view"
        >
          Admin
        </span>
      </div>
      <p
        className={clsx('mt-2 max-w-2xl text-sm leading-relaxed', theme === 'dark' ? 'text-slate-300' : 'text-slate-600')}
      >
        {description}
      </p>
    </div>
  )
}

export function AdminAlert({ children, theme = 'light' }: { children: ReactNode; theme?: Theme }) {
  return (
    <div
      className={clsx(
        'mb-6 rounded-2xl border px-4 py-3 text-sm shadow-sm ring-1',
        theme === 'dark'
          ? 'border-amber-400/35 bg-amber-950/55 text-amber-50 ring-amber-400/25'
          : 'border-amber-200/90 bg-gradient-to-br from-amber-50 via-amber-50/80 to-orange-50/40 text-amber-950 ring-amber-100/80',
      )}
    >
      {children}
    </div>
  )
}

const statAccents = {
  amber: 'from-amber-500 via-amber-400 to-orange-400/70',
  violet: 'from-brand-600 via-violet-500 to-fuchsia-500/70',
  sky: 'from-sky-500 via-sky-400 to-cyan-400/70',
  slate: 'from-slate-600 via-slate-500 to-slate-400/70',
} as const

export function AdminStatCard({
  label,
  value,
  icon,
  accent = 'amber',
  subtext,
  theme = 'light',
}: {
  label: string
  value: ReactNode
  icon?: ReactNode
  accent?: keyof typeof statAccents
  subtext?: string
  theme?: Theme
}) {
  const dark = theme === 'dark'
  return (
    <div
      className={clsx(
        'group relative overflow-hidden rounded-[1.25rem] p-6 transition duration-200',
        dark
          ? 'border border-slate-600/70 bg-slate-900/80 hover:-translate-y-0.5 hover:border-amber-500/35'
          : 'border border-slate-200/80 bg-white shadow-[var(--shadow-soft)] hover:-translate-y-0.5 hover:shadow-md',
        'motion-reduce:transition-none motion-reduce:hover:translate-y-0',
      )}
    >
      <div
        className={clsx(
          'absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-90 transition group-hover:opacity-100',
          statAccents[accent],
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div
            className={clsx(
              'text-xs font-semibold uppercase tracking-wide',
              dark ? 'text-slate-400' : 'text-slate-500',
            )}
          >
            {label}
          </div>
          <div
            className={clsx('mt-2 text-3xl font-semibold tabular-nums tracking-tight', dark ? 'text-white' : 'text-slate-900')}
          >
            {value}
          </div>
          {subtext ? (
            <div className={clsx('mt-1.5 text-xs', dark ? 'text-slate-400' : 'text-slate-500')}>{subtext}</div>
          ) : null}
        </div>
        {icon ? (
          <div
            className={clsx(
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 transition',
              dark ? 'bg-amber-500/15 text-amber-100 ring-amber-400/35' : 'bg-amber-50 text-amber-800 ring-amber-100/90',
            )}
          >
            {icon}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function AdminTableCard({ children, className, theme = 'light' }: { children: ReactNode; className?: string; theme?: Theme }) {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-[1.25rem] shadow-sm ring-1',
        theme === 'dark' ? 'border border-slate-600/60 bg-slate-900/80 ring-slate-600/50' : 'border-slate-200/80 bg-white ring-slate-200/80',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function AdminLoadingLine({ theme = 'light' }: { theme?: Theme }) {
  return (
    <div className={clsx('flex items-center gap-2 text-sm', theme === 'dark' ? 'text-slate-300' : 'text-slate-600')}>
      <span className="inline-flex h-4 w-4 animate-pulse rounded-full bg-amber-500/70" aria-hidden />
      Loading…
    </div>
  )
}
