import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Container } from '../../components/layout/Container'

export function PublicInfoLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f7fb] py-10">
      <Container className="mx-auto max-w-2xl px-4 sm:px-6">
        <p className="text-sm text-slate-500">
          <Link className="font-semibold text-brand-700 hover:underline" to="/">
            ← Home
          </Link>
        </p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">{children}</div>
      </Container>
    </div>
  )
}
