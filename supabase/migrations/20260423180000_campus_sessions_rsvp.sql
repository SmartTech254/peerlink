-- Campus-wide sessions: guests optional; all students can read; RSVP to "join"

alter table public.sessions
  add column if not exists is_campus_event boolean not null default false;

alter table public.sessions
  alter column guest_id drop not null;

-- Drop legacy not-null if any explicit constraint (none in v1) — row check below enforces shape

alter table public.sessions drop constraint if exists sessions_guest_campus_check;
alter table public.sessions
  add constraint sessions_guest_campus_check check (
    (is_campus_event = true and guest_id is null)
    or (is_campus_event = false and guest_id is not null)
  );

-- RLS: everyone can see campus sessions; 1:1 only host + guest
drop policy if exists "sess_select" on public.sessions;
create policy "sess_select" on public.sessions for select to authenticated using (
  host_id = auth.uid()
  or (guest_id is not null and guest_id = auth.uid())
  or is_campus_event = true
);

-- Only host can create. Either campus (no guest) or 1:1 with a distinct peer
drop policy if exists "sess_insert" on public.sessions;
create policy "sess_insert" on public.sessions for insert to authenticated with check (
  host_id = auth.uid()
  and (
    (is_campus_event = true and guest_id is null)
    or (
      is_campus_event = false
      and guest_id is not null
      and guest_id <> host_id
    )
  )
);

drop policy if exists "sess_update" on public.sessions;
create policy "sess_update" on public.sessions for update to authenticated using (
  host_id = auth.uid()
  or (guest_id is not null and guest_id = auth.uid())
);

-- RSVP: who is "going" to a campus event
create table if not exists public.session_rsvps (
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

create index if not exists idx_session_rsvps_session on public.session_rsvps(session_id);

alter table public.session_rsvps enable row level security;

drop policy if exists "session_rsvp_select" on public.session_rsvps;
-- Anyone signed in can see counts / who's going for visibility on campus
create policy "session_rsvp_select" on public.session_rsvps for select to authenticated using (true);

drop policy if exists "session_rsvp_insert" on public.session_rsvps;
create policy "session_rsvp_insert" on public.session_rsvps for insert to authenticated with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.sessions s
    where s.id = session_id
      and s.is_campus_event = true
      and s.status = 'upcoming'
  )
);

drop policy if exists "session_rsvp_delete" on public.session_rsvps;
create policy "session_rsvp_delete" on public.session_rsvps for delete to authenticated using (user_id = auth.uid());
