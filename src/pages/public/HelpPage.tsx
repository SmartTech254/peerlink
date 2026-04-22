import { PublicInfoLayout } from './PublicInfoLayout'
import { Link } from 'react-router-dom'

export function HelpPage() {
  return (
    <PublicInfoLayout title="Help">
      <p>Need support? This section will grow with FAQs, campus contacts, and troubleshooting.</p>
      <p>
        In the app, start with <Link className="font-semibold text-brand-700 hover:underline" to="/explore">Explore</Link>,{' '}
        <Link className="font-semibold text-brand-700 hover:underline" to="/matches">Matches</Link>, and{' '}
        <Link className="font-semibold text-brand-700 hover:underline" to="/sessions">Sessions</Link> after you sign in.
      </p>
    </PublicInfoLayout>
  )
}
