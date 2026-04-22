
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

