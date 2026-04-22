-- DM helper
create or replace function public.get_or_create_dm(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  c_id uuid;
  me uuid;
begin
  me := auth.uid();
  if p_other_user_id is null or p_other_user_id = me then
    raise exception 'Invalid peer';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_other_user_id) then
    raise exception 'User not found';
  end if;

  select c.id into c_id
  from public.conversations c
  where (select count(*)::int from public.conversation_participants cp where cp.conversation_id = c.id) = 2
    and exists (select 1 from public.conversation_participants x where x.conversation_id = c.id and x.user_id = me)
    and exists (select 1 from public.conversation_participants x where x.conversation_id = c.id and x.user_id = p_other_user_id)
  limit 1;

  if c_id is not null then
    return c_id;
  end if;

  insert into public.conversations default values
  returning id into c_id;

  insert into public.conversation_participants (conversation_id, user_id) values
    (c_id, me),
    (c_id, p_other_user_id);

  return c_id;
end;
$$;

grant execute on function public.get_or_create_dm(uuid) to authenticated;

-- Public bucket for avatars (optional; create if missing)
insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true)
  on conflict (id) do nothing;

drop policy if exists "avatars public read" on storage.objects;
create policy "avatars public read" on storage.objects for select to public using (bucket_id = 'avatars');

drop policy if exists "avatars insert own" on storage.objects;
create policy "avatars insert own" on storage.objects for insert to authenticated with check (
  bucket_id = 'avatars' and (name::text like (auth.uid()::text || '/%'))
);

drop policy if exists "avatars update own" on storage.objects;
create policy "avatars update own" on storage.objects for update to authenticated using (
  bucket_id = 'avatars' and (name::text like (auth.uid()::text || '/%'))
);

drop policy if exists "avatars delete own" on storage.objects;
create policy "avatars delete own" on storage.objects for delete to authenticated using (
  bucket_id = 'avatars' and (name::text like (auth.uid()::text || '/%'))
);

-- Realtime: run in Supabase dashboard if needed:
-- alter publication supabase_realtime add table public.messages;
