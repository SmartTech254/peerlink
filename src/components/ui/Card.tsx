import { clsx } from 'clsx'
import type { HTMLAttributes } from 'react'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx('rounded-2xl bg-white shadow-[var(--shadow-card)] ring-1 ring-slate-200', className)}
      {...props}
    />
  )
}

