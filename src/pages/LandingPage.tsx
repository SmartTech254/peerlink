import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

const categories = ['Academics', 'Tech', 'Career', 'Creative', 'Language', 'Lifestyle']
const popular = [
  { title: 'Calculus I study group', tag: 'Academics', lessons: 6, instructor: 'Adam S.', rating: 4.8 },
  { title: 'React code review session', tag: 'Tech', lessons: 4, instructor: 'Nia J.', rating: 4.7 },
  { title: 'Figma UI critique', tag: 'Creative', lessons: 3, instructor: 'Ravi P.', rating: 4.9 },
  { title: 'SQL interview practice', tag: 'Career', lessons: 5, instructor: 'Grace C.', rating: 4.6, photo: '/skills/sql.jpg' },
  { title: 'Public speaking coaching', tag: 'Career', lessons: 4, instructor: 'Mina O.', rating: 4.7 },
  { title: 'French conversation circle', tag: 'Language', lessons: 6, instructor: 'Sara K.', rating: 4.5 },
]

function skillPhotoUrl(tag: string) {
  switch (tag) {
    case 'Academics':
      return '/skills/academics.jpg'
    case 'Tech':
      return '/skills/tech.jpg'
    case 'Career':
      return '/skills/career.jpg'
    case 'Creative':
      return '/skills/creative.jpg'
    case 'Language':
      return '/skills/language.jpg'
    case 'Lifestyle':
      return '/skills/lifestyle.jpg'
    default:
      return '/skills/tech.jpg'
  }
}

function WideWrap({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={[
        // Full-bleed layout: no max-width container; keep only small gutters.
        // Keep gutters extremely small so content hugs edges on large screens.
        'w-full px-2 sm:px-3 lg:px-4 xl:px-5',
        className ?? '',
      ].join(' ')}
    >
      {children}
    </div>
  )
}

function HeroWrap({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={[
        // Hero needs more “safe area” so the headline doesn’t feel glued to the edge.
        // Background remains full-bleed because the wrapper is only for content.
        'w-full px-6 sm:px-10 lg:px-16 xl:px-20 2xl:px-24',
        className ?? '',
      ].join(' ')}
    >
      {children}
    </div>
  )
}

function StarRow({ value }: { value: number }) {
  const full = Math.floor(value)
  const half = value - full >= 0.5
  const count = full + (half ? 1 : 0)

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => {
        const active = i < count
        return (
          <svg
            key={i}
            width="14"
            height="14"
            viewBox="0 0 24 24"
            role="presentation"
            aria-hidden="true"
            className={active ? 'text-brand-400' : 'text-white/25'}
            fill="currentColor"
          >
            <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
          </svg>
        )
      })}
      <span className="ml-1 text-xs font-semibold text-white/70">{value.toFixed(1)}</span>
    </div>
  )
}

function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[clamp(22rem,38vw,42rem)]">
      <div className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-[3rem] bg-brand-500/20 blur-2xl" />
      <div className="pointer-events-none absolute -right-10 top-4 h-36 w-36 rounded-[3rem] bg-fuchsia-400/15 blur-2xl" />
      <div className="pointer-events-none absolute right-16 bottom-0 h-36 w-36 rounded-[3rem] bg-cyan-300/10 blur-2xl" />

      <div className="relative aspect-square w-full">
        {/* Big circle */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/10 to-white/0 ring-1 ring-white/14 shadow-[0_40px_120px_rgba(0,0,0,0.55)]" />
        <div className="absolute inset-4 rounded-full bg-[radial-gradient(700px_450px_at_30%_30%,rgba(124,58,237,0.35),transparent_60%),radial-gradient(700px_450px_at_70%_80%,rgba(34,211,238,0.18),transparent_60%)] ring-1 ring-white/10" />

        {/* Center label */}
        <div className="absolute left-1/2 top-1/2 w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-[2.25rem] bg-white/10 p-5 text-center ring-1 ring-white/14 backdrop-blur">
          <div className="text-xs font-semibold uppercase tracking-wide text-white/60">How PeerLink works</div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-white">Profile → Match</div>
          <div className="mt-1 text-sm font-semibold text-white/80">Chat → Book → Review</div>
        </div>

        {/* Points around circle */}
        {[
          { t: 'Create profile', d: 'Bio + teach/learn', x: '10%', y: '18%' },
          { t: 'Smart matches', d: 'Skill overlap', x: '72%', y: '14%' },
          { t: 'Realtime chat', d: 'Instant messaging', x: '84%', y: '52%' },
          { t: 'Book sessions', d: 'Schedule quickly', x: '62%', y: '82%' },
          { t: 'Ratings', d: 'Build trust', x: '18%', y: '82%' },
        ].map((p) => (
          <div
            key={p.t}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/14 backdrop-blur"
            style={{ left: p.x, top: p.y }}
          >
            <div className="text-sm font-semibold text-white">{p.t}</div>
            <div className="mt-0.5 text-xs text-white/60">{p.d}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070717] text-white">
      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(1000px_520px_at_12%_6%,rgba(124,58,237,0.42),transparent_60%),radial-gradient(900px_520px_at_86%_0%,rgba(168,85,247,0.38),transparent_60%),radial-gradient(900px_520px_at_72%_92%,rgba(34,211,238,0.16),transparent_65%)]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a0b3b]/55 via-transparent to-transparent" />

          <HeroWrap className="relative py-12 sm:py-16 lg:py-18">
            <div className="relative grid items-start gap-12 lg:grid-cols-2">
              <div className="relative z-10 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85 ring-1 ring-white/15">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-300/80" />
                    Built for peer learning
                  </span>
                  <span className="hidden text-xs text-white/55 sm:inline">
                    Profiles • Matching • Realtime chat • Sessions
                  </span>
                </div>

                <h1 className="mt-6 text-[clamp(2.5rem,3.8vw,4.35rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-white">
                  Exchange skills on campus with top{' '}
                  <span className="bg-gradient-to-r from-brand-300 via-fuchsia-300 to-cyan-200 bg-clip-text font-extrabold text-transparent">
                    peers
                  </span>
                  .
                </h1>

                <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-white/70 sm:text-base">
                  PeerLink is a campus skill exchange — academics, tech, creative, career, and everything in between.
                  Create your profile, list what you can teach and what you want, then match, chat, and book a session.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/register">
                    <Button className="h-11 bg-brand-600 px-6 text-white hover:bg-brand-700">Join for free</Button>
                  </Link>
                  <Button
                    variant="ghost"
                    className="h-11 rounded-xl bg-transparent px-6 text-white ring-1 ring-white/20 hover:bg-white/10"
                    type="button"
                  >
                    Explore skills
                  </Button>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {[
                    { label: 'Over 2k students', sub: 'Active learners' },
                    { label: '60+ skills', sub: 'Across departments' },
                  ].map((x) => (
                    <div key={x.label} className="flex items-center gap-3 rounded-2xl bg-white/6 px-4 py-3 ring-1 ring-white/10">
                      <div className="h-9 w-9 rounded-xl bg-white/10 ring-1 ring-white/10" />
                      <div>
                        <div className="text-sm font-semibold text-white">{x.label}</div>
                        <div className="text-xs text-white/60">{x.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>

              </div>

              <div className="pointer-events-none relative mt-2 flex justify-start lg:mt-0 lg:justify-end">
                <HeroIllustration />
              </div>
            </div>
          </HeroWrap>

          {/* Wave divider */}
          <svg
            className="absolute bottom-0 left-0 right-0 w-full"
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,96 C240,160 480,160 720,112 C960,64 1200,64 1440,96 L1440,160 L0,160 Z"
              fill="rgba(255,255,255,0.55)"
            />
            <path
              d="M0,112 C240,176 480,176 720,124 C960,72 1200,72 1440,112 L1440,160 L0,160 Z"
              fill="#ffffff"
            />
          </svg>
        </section>

        <div className="bg-white text-slate-900">
          <section id="about" className="relative">
            <WideWrap className="py-12 sm:py-16">
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  {
                    title: 'Create your profile',
                    desc: 'Add a bio, your skills, and what you want to learn. Your profile looks professional from day one.',
                  },
                  {
                    title: 'Get smart matches',
                    desc: 'We match by overlapping “teach” and “learn” skills, plus activity and ratings (coming next).',
                  },
                  {
                    title: 'Chat & book sessions',
                    desc: 'Message instantly, schedule a session, then rate and review to build trust.',
                  },
                ].map((x) => (
                  <Card
                    key={x.title}
                    className="group bg-white p-4 ring-1 ring-slate-200 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)] hover:ring-brand-200 sm:p-5"
                  >
                    <div className="text-sm font-semibold text-slate-900 sm:text-base">{x.title}</div>
                    <div className="mt-2 text-sm leading-relaxed text-slate-600">{x.desc}</div>
                  </Card>
                ))}
              </div>
            </WideWrap>
          </section>

          <section id="skills" className="relative">
            <WideWrap className="py-10 sm:py-14">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-2xl font-semibold tracking-tight text-slate-900">Popular skill sessions</div>
                <div className="mt-1 text-sm text-slate-600">Quick sessions from students on your campus.</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popular.map((x) => (
                <Card
                  key={x.title}
                  className="group overflow-hidden bg-white p-0 ring-1 ring-slate-200 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(15,23,42,0.12)] hover:ring-brand-200"
                >
                  <div className="relative aspect-[16/9] bg-slate-100">
                    <img
                      src={'photo' in x && typeof x.photo === 'string' ? x.photo : skillPhotoUrl(x.tag)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/5 to-transparent" />
                    <div className="absolute left-3 top-3 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-slate-900 ring-1 ring-white/60">
                      {x.tag}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-semibold text-slate-500">{x.lessons} sessions</div>
                      <div className="text-slate-500">
                        <StarRow value={x.rating} />
                      </div>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-slate-900">{x.title}</div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="text-xs text-slate-600">Hosted by {x.instructor}</div>
                      <Button
                        variant="ghost"
                        className="h-8 rounded-xl bg-slate-50 px-3 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
                      >
                        View
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </WideWrap>
          </section>

          <section id="contact" className="relative">
            <WideWrap className="pb-12 pt-2 sm:pb-16">
              <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-slate-900 to-[#120b2a] p-6 ring-1 ring-slate-200/20 sm:p-10">
              <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-[4rem] bg-brand-500/25 blur-3xl" />
              <div className="pointer-events-none absolute -right-20 top-0 h-56 w-56 rounded-[4rem] bg-fuchsia-500/20 blur-3xl" />
              <div className="pointer-events-none absolute bottom-0 right-24 h-56 w-56 rounded-[4rem] bg-cyan-300/10 blur-3xl" />

              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Build your campus network — one session at a time.
                  </div>
                  <div className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">
                    Create a profile, add what you can teach and what you want to learn, then match with peers and book
                    a session in minutes.
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-white/70">
                    {['Fast onboarding', 'Realtime chat', 'Scheduling', 'Ratings'].map((x) => (
                      <span key={x} className="rounded-full bg-white/6 px-3 py-1 ring-1 ring-white/10">
                        {x}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link to="/register">
                    <Button className="h-11 w-full bg-brand-600 px-6 text-white hover:bg-brand-700 sm:w-auto">
                      Get started
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button
                      variant="ghost"
                      className="h-11 w-full rounded-xl bg-white/6 px-6 text-white ring-1 ring-white/12 hover:bg-white/10 sm:w-auto"
                    >
                      Sign in
                    </Button>
                  </Link>
                </div>
              </div>
              </div>
          </WideWrap>
          </section>
        </div>

        {/* Curve into footer (subtle, no white band) */}
        <svg className="block w-full bg-white" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,24 C240,64 480,64 720,40 C960,16 1200,16 1440,24 L1440,80 L0,80 Z"
            fill="#060612"
          />
        </svg>

        <footer className="border-t border-white/10 bg-[#060612]">
          <WideWrap className="py-10 sm:py-12">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/80 to-fuchsia-500/50 text-white ring-1 ring-white/15">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-white">
                      <path d="M13 2L3 14h8l-1 8 11-14h-8l0-6Z" fill="currentColor" opacity="0.95" />
                    </svg>
                  </span>
                  <div className="leading-tight">
                    <div className="text-base font-semibold text-white">PeerLink</div>
                    <div className="text-xs font-medium text-white/55">Campus skill exchange</div>
                  </div>
                </div>
                <div className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
                  A premium peer-to-peer platform for any skill — academics, tech, creative, career, language, and more.
                </div>
                <div className="mt-4 text-sm text-white/60">
                  <span className="font-semibold text-white/75">Email:</span> support@peerlink.local
                </div>
              </div>

              <div className="grid gap-8 sm:grid-cols-3 lg:col-span-7">
                <div>
                  <div className="text-sm font-semibold text-white">Product</div>
                  <div className="mt-3 space-y-2 text-sm text-white/65">
                    <a className="block hover:text-white" href="/#about">
                      How it works
                    </a>
                    <a className="block hover:text-white" href="/#skills">
                      Skills
                    </a>
                    <a className="block hover:text-white" href="/#community">
                      Community
                    </a>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Company</div>
                  <div className="mt-3 space-y-2 text-sm text-white/65">
                    <a className="block hover:text-white" href="/#contact">
                      Contact
                    </a>
                    <Link className="block hover:text-white" to="/register">
                      Join
                    </Link>
                    <Link className="block hover:text-white" to="/login">
                      Sign in
                    </Link>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Newsletter</div>
                  <div className="mt-3 text-sm text-white/65">Get feature updates for the campus launch.</div>
                  <form className="mt-3 flex gap-2">
                    <input
                      type="email"
                      placeholder="you@university.edu"
                      className="h-10 w-full rounded-xl bg-white/6 px-3 text-sm text-white ring-1 ring-white/10 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                    />
                    <Button className="h-10 px-4 text-sm">Join</Button>
                  </form>
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
              <div>© {new Date().getFullYear()} PeerLink. All rights reserved.</div>
              <div className="flex flex-wrap gap-4">
                <Link className="hover:text-white" to="/privacy">
                  Privacy
                </Link>
                <Link className="hover:text-white" to="/terms">
                  Terms
                </Link>
                <Link className="hover:text-white" to="/help">
                  Help
                </Link>
              </div>
            </div>
          </WideWrap>
        </footer>
      </main>
    </div>
  )
}

