-- Hardening: RLS on conversation_participants is prone to self-recursion. Expose a
-- SECURITY DEFINER helper that checks membership without re-entering RLS, then
-- use it for conversations + messages policies too.

create or replace function public.user_is_in_conversation(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_participants cp
    where cp.conversation_id = p_conversation_id
      and cp.user_id = auth.uid()
  );
$$;

revoke all on function public.user_is_in_conversation(uuid) from public;
grant execute on function public.user_is_in_conversation(uuid) to authenticated;

drop policy if exists "cp_select" on public.conversation_participants;
create policy "cp_select" on public.conversation_participants
  for select
  to authenticated
  using (public.user_is_in_conversation(conversation_id));

drop policy if exists "conv_select" on public.conversations;
create policy "conv_select" on public.conversations
  for select
  to authenticated
  using (public.user_is_in_conversation(id));

drop policy if exists "msg_select" on public.messages;
create policy "msg_select" on public.messages
  for select
  to authenticated
  using (public.user_is_in_conversation(conversation_id));

drop policy if exists "msg_insert" on public.messages;
create policy "msg_insert" on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.user_is_in_conversation(conversation_id)
  );
