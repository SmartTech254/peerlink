-- PeerLink core schema. Run in Supabase SQL editor or via CLI after linking a project.
-- Enable extensions
create extension if not exists pgcrypto;

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  email text,
  bio text default '' not null,
  avatar_url text,
  onboarded boolean default false not null,
  is_admin boolean default false not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Skills per user
create table if not exists public.user_skills (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill text not null,
  kind text not null check (kind in ('teach', 'learn')),
  created_at timestamptz default now() not null,
  unique (user_id, lower(skill), kind)
);

create index if not exists idx_user_skills_user on public.user_skills(user_id);
create index if not exists idx_user_skills_skill on public.user_skills(lower(skill));

-- Conversations & messages
create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now() not null
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now() not null
);

create index if not exists idx_messages_conv_created on public.messages(conversation_id, created_at);

-- Sessions
create table if not exists public.sessions (
  id uuid default gen_random_uuid() primary key,
  host_id uuid not null references public.profiles(id) on delete cascade,
  guest_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  start_at timestamptz not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'cancelled')),
  created_at timestamptz default now() not null
);

create index if not exists idx_sessions_host on public.sessions(host_id, start_at);
create index if not exists idx_sessions_guest on public.sessions(guest_id, start_at);

-- Feedback / ratings
create table if not exists public.feedback (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.sessions(id) on delete set null,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now() not null
);

create index if not exists idx_feedback_to on public.feedback(to_user_id);
create index if not exists idx_feedback_from_session on public.feedback(from_user_id, session_id);

-- Notifications
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  read boolean default false not null,
  link text,
  created_at timestamptz default now() not null
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- RLS
alter table public.profiles enable row level security;
alter table public.user_skills enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.sessions enable row level security;
alter table public.feedback enable row level security;
alter table public.notifications enable row level security;

-- Profiles
drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all" on public.profiles for select to authenticated using (true);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles for update to authenticated using (auth.uid() = id);

-- User skills
drop policy if exists "user_skills_select_all" on public.user_skills;
create policy "user_skills_select_all" on public.user_skills for select to authenticated using (true);

drop policy if exists "user_skills_write_self" on public.user_skills;
create policy "user_skills_write_self" on public.user_skills for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Conversations: visible if participant
drop policy if exists "conv_select" on public.conversations;
create policy "conv_select" on public.conversations for select to authenticated using (
  exists (select 1 from public.conversation_participants p where p.conversation_id = id and p.user_id = auth.uid())
);

drop policy if exists "conv_insert" on public.conversations;
create policy "conv_insert" on public.conversations for insert to authenticated with check (true);

-- Participants
drop policy if exists "cp_select" on public.conversation_participants;
create policy "cp_select" on public.conversation_participants for select to authenticated using (
  exists (select 1 from public.conversation_participants x where x.conversation_id = conversation_id and x.user_id = auth.uid())
);

drop policy if exists "cp_write" on public.conversation_participants;
drop policy if exists "cp_insert_pair" on public.conversation_participants;
drop policy if exists "cp_insert_all" on public.conversation_participants;
-- Tighten later: this allows flexible DM / group creation; pair creation is expected via app flow.
create policy "cp_insert_all" on public.conversation_participants for insert to authenticated with check (true);

-- Messages
drop policy if exists "msg_select" on public.messages;
create policy "msg_select" on public.messages for select to authenticated using (
  exists (select 1 from public.conversation_participants p where p.conversation_id = messages.conversation_id and p.user_id = auth.uid())
);

drop policy if exists "msg_insert" on public.messages;
create policy "msg_insert" on public.messages for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (select 1 from public.conversation_participants p where p.conversation_id = conversation_id and p.user_id = auth.uid())
);

-- Sessions
drop policy if exists "sess_select" on public.sessions;
create policy "sess_select" on public.sessions for select to authenticated using (host_id = auth.uid() or guest_id = auth.uid());

drop policy if exists "sess_insert" on public.sessions;
create policy "sess_insert" on public.sessions for insert to authenticated with check (host_id = auth.uid() or guest_id = auth.uid());

drop policy if exists "sess_update" on public.sessions;
create policy "sess_update" on public.sessions for update to authenticated using (host_id = auth.uid() or guest_id = auth.uid());

-- Feedback
drop policy if exists "fb_select" on public.feedback;
create policy "fb_select" on public.feedback for select to authenticated using (from_user_id = auth.uid() or to_user_id = auth.uid());

drop policy if exists "fb_insert" on public.feedback;
create policy "fb_insert" on public.feedback for insert to authenticated with check (from_user_id = auth.uid());

-- Notifications
drop policy if exists "nt_select" on public.notifications;
create policy "nt_select" on public.notifications for select to authenticated using (user_id = auth.uid());

drop policy if exists "nt_update" on public.notifications;
create policy "nt_update" on public.notifications for update to authenticated using (user_id = auth.uid());

drop policy if exists "nt_insert" on public.notifications;
-- Allow creating notifications for other users (e.g. new message) from the client; tighten in production with an RPC.
create policy "nt_insert" on public.notifications for insert to authenticated with check (true);

