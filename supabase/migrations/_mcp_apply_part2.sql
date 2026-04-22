-- Admin read stats (is_admin on profiles)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Match query: peer users with complementary skill overlap
create or replace function public.get_user_matches(p_user_id uuid)
returns table (
  matched_user_id uuid,
  full_name text,
  bio text,
  avatar_url text,
  teach text[],
  learn text[],
  reason text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.full_name,
    p.bio,
    p.avatar_url,
    coalesce(t.teach, array[]::text[]),
    coalesce(l.learn, array[]::text[]),
    case
      when t_overlap.skills is not null and l_overlap.skills is not null then
        'You teach: ' || t_overlap.skills || ' · They teach: ' || l_overlap.skills
      when t_overlap.skills is not null then
        'You can teach: ' || t_overlap.skills
      when l_overlap.skills is not null then
        'You can learn: ' || l_overlap.skills
      else
        'Shared skill interest'
    end
  from public.profiles p
  left join lateral (
    select array_agg(distinct s.skill) as teach
    from public.user_skills s
    where s.user_id = p.id and s.kind = 'teach'
  ) t on true
  left join lateral (
    select array_agg(distinct s.skill) as learn
    from public.user_skills s
    where s.user_id = p.id and s.kind = 'learn'
  ) l on true
  left join lateral (
    select string_agg(m.skill, ', ' order by m.skill) as skills
    from public.user_skills m
    join public.user_skills o on
      m.user_id = p_user_id and o.user_id = p.id
      and m.kind = 'teach' and o.kind = 'learn'
      and lower(m.skill) = lower(o.skill)
  ) t_overlap on true
  left join lateral (
    select string_agg(m.skill, ', ' order by m.skill) as skills
    from public.user_skills m
    join public.user_skills o on
      m.user_id = p_user_id and o.user_id = p.id
      and m.kind = 'learn' and o.kind = 'teach'
      and lower(m.skill) = lower(o.skill)
  ) l_overlap on true
  where
    p.id <> p_user_id
    and p.onboarded = true
    and (t_overlap.skills is not null or l_overlap.skills is not null);
$$;

grant execute on function public.get_user_matches(uuid) to authenticated;

-- List distinct skills for explore
create or replace function public.list_skills()
returns table (name text, usage_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select lower(s.skill) as name, count(*)::bigint as usage_count
  from public.user_skills s
  group by lower(s.skill)
  order by usage_count desc, name asc;
$$;

grant execute on function public.list_skills() to authenticated;

