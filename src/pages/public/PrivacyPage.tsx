import { PublicInfoLayout } from './PublicInfoLayout'

export function PrivacyPage() {
  return (
    <PublicInfoLayout title="Privacy">
      <p>
        PeerLink is under active development. A full privacy policy describing what data we collect, how we use it, and your
        rights will be published here before any production launch.
      </p>
      <p className="text-slate-600">For now, assume typical Supabase-stored account and profile data as configured in your project.</p>
    </PublicInfoLayout>
  )
}
