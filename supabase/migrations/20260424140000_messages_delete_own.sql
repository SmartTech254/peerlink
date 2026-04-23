-- Allow users to delete their own messages in conversations they belong to
drop policy if exists "msg_delete_own" on public.messages;
create policy "msg_delete_own" on public.messages
  for delete
  to authenticated
  using (
    sender_id = auth.uid()
    and public.user_is_in_conversation(conversation_id)
  );
