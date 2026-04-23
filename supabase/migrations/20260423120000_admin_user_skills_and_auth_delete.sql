-- Admins can manage any row in user_skills (in addition to self-service policy).
drop policy if exists "user_skills_admin_all" on public.user_skills;
create policy "user_skills_admin_all" on public.user_skills
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Remove auth user (CASCADE to profiles, user_skills, sessions, etc. where FK allows).
-- Password hashes live in auth.users and are never exposed to the client.
create or replace function public.admin_delete_auth_user(p_target_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  other_admins int;
  deleted_n int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  if p_target_id = auth.uid() then
    raise exception 'cannot delete your own account from the admin panel';
  end if;
  if exists (select 1 from public.profiles p where p.id = p_target_id and p.is_admin) then
    select count(*)::int into other_admins from public.profiles p where p.is_admin and p.id <> p_target_id;
    if other_admins = 0 then
      raise exception 'cannot remove the last admin user';
    end if;
  end if;
  delete from auth.users where id = p_target_id;
  get diagnostics deleted_n = row_count;
  if deleted_n = 0 then
    raise exception 'user not found';
  end if;
end;
$$;

create or replace function public.admin_delete_skill_everywhere(p_skill text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  if trim(coalesce(p_skill, '')) = '' then
    return 0;
  end if;
  delete from public.user_skills
  where lower(trim(skill)) = lower(trim(p_skill));
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.admin_delete_auth_user(uuid) from public;
grant execute on function public.admin_delete_auth_user(uuid) to authenticated;

revoke all on function public.admin_delete_skill_everywhere(text) from public;
grant execute on function public.admin_delete_skill_everywhere(text) to authenticated;
