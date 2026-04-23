-- Fix infinite recursion: reading conversation_participants used a self-referencing EXISTS,
-- which re-evaluated RLS on the same table. Allow SELECT if the row's conversation is one
-- the current user belongs to (subquery only scans the user's own participant rows first).

drop policy if exists "cp_select" on public.conversation_participants;
create policy "cp_select" on public.conversation_participants
  for select
  to authenticated
  using (
    conversation_id in (
      select p.conversation_id
      from public.conversation_participants p
      where p.user_id = auth.uid()
    )
  );
