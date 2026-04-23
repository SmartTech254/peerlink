import { Link } from 'react-router-dom'
import { Container } from '../components/layout/Container'
import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="py-16">
      <Container className="mx-auto max-w-md px-4 text-center sm:px-6">
        <div className="text-3xl font-semibold text-slate-900">Page not found</div>
        <div className="mt-2 text-sm text-slate-600">The page you’re looking for doesn’t exist.</div>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button>Go home</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="secondary">Dashboard</Button>
          </Link>
        </div>
      </Container>
    </div>
  )
}

