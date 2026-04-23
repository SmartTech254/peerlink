import { Link } from 'react-router-dom'
import { Container } from '../../components/layout/Container'
import { Card } from '../../components/ui/Card'

type Props = {
  title: string
  description?: string
  backTo?: { label: string; to: string }
}

/**
 * Use for routes you’ll flesh out later (e.g. community, advanced filters).
 */
export function PlaceholderPage({ title, description, backTo = { label: 'Dashboard', to: '/dashboard' } }: Props) {
  return (
    <div className="py-8">
      <Container className="mx-auto max-w-xl">
        <div className="text-2xl font-semibold text-slate-900">{title}</div>
        {description ? <p className="mt-2 text-sm text-slate-600">{description}</p> : null}
        <Card className="mt-6 p-6">
          <p className="text-sm text-slate-700">This area is ready for the next build step. Navigation and auth are already wired.</p>
          <div className="mt-4">
            <Link className="text-sm font-semibold text-brand-700 hover:underline" to={backTo.to}>
              {backTo.label} →
            </Link>
          </div>
        </Card>
      </Container>
    </div>
  )
}
