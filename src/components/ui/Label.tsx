import { twMerge } from 'tailwind-merge'
import type { LabelHTMLAttributes } from 'react'

/** Merges so `className` overrides defaults (e.g. `text-slate-300` replaces `text-slate-700` on dark surfaces). */
export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={twMerge('text-sm font-medium text-slate-700', className)} {...props} />
}

