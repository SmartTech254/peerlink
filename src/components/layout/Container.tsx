import { clsx } from 'clsx'
import type { HTMLAttributes } from 'react'

/**
 * Full width of the parent (e.g. Peerlink `main`, which already caps at 1600px + horizontal padding).
 * Add `max-w-* mx-auto` in `className` for centered narrow layouts (book flow, public pages).
 */
export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('w-full', className)} {...props} />
}

