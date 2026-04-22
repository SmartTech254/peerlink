import type { ReactNode } from 'react'
import { Card } from '../ui/Card'

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <div className="min-h-[calc(100vh-76px)] bg-slate-50">
      <div className="mx-auto w-full max-w-md px-4 py-10">
        <div className="overflow-hidden rounded-[2.25rem] bg-white shadow-[0_30px_80px_rgba(15,23,42,0.18)] ring-1 ring-slate-200">
          <div className="relative bg-gradient-to-br from-brand-600 via-brand-500 to-cyan-400 px-8 pb-14 pt-10 text-white">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-white">
                  <path d="M13 2L3 14h8l-1 8 11-14h-8l0-6Z" fill="currentColor" opacity="0.95" />
                </svg>
              </span>
              PeerLink
            </div>

            <div className="mt-6 text-2xl font-semibold tracking-tight">{title}</div>
            {subtitle ? <div className="mt-1 text-sm text-white/85">{subtitle}</div> : null}

            {/* Wave */}
            <svg
              className="absolute bottom-0 left-0 right-0 w-full"
              viewBox="0 0 1440 140"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,72 C240,140 480,140 720,96 C960,52 1200,52 1440,72 L1440,140 L0,140 Z"
                fill="rgba(255,255,255,0.75)"
              />
              <path
                d="M0,90 C240,158 480,158 720,112 C960,66 1200,66 1440,90 L1440,140 L0,140 Z"
                fill="#ffffff"
              />
            </svg>
          </div>

          <Card className="rounded-none border-0 bg-white p-7 shadow-none ring-0">
            {children}
          </Card>
        </div>
      </div>
    </div>
  )
}

