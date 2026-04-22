-- Run in: Supabase Dashboard → SQL → New query
--
-- Fills/updates public.profiles + public.user_skills for the test emails.
-- Prerequisite: both users must exist in Authentication (same emails as the seed).
--
-- If you have NO users yet, do ONE of:
--   • Add line to .env: SUPABASE_SERVICE_ROLE_KEY="..." (service_role from API settings)
--     then from project root:  npm run seed:test-users
--   • Or: Dashboard → Authentication → Add user  (create both with emails below, auto-confirm, set passwords)
--
-- Test logins:
--   peerlink.student@test.edu  /  PeerLink-Student-Test2026!
--   peerlink.admin@test.edu    /  PeerLink-Admin-Test2026!

do $$
declare
  sid uuid;
  aid uuid;
begin
  select id into sid from auth.users where email = 'peerlink.student@test.edu' limit 1;
  select id into aid from auth.users where email = 'peerlink.admin@test.edu' limit 1;

  if sid is null or aid is null then
    raise exception
      'Missing auth users. Add SUPABASE_SERVICE_ROLE_KEY to .env and run: npm run seed:test-users  (or create both users under Authentication with these exact emails).';
  end if;

  insert into public.profiles (id, email, full_name, bio, onboarded, is_admin, updated_at)
  values
    (sid, 'peerlink.student@test.edu', 'Test Student', 'I am a seeded test student for PeerLink.', true, false, now()),
    (aid, 'peerlink.admin@test.edu', 'Test Admin', 'I am a seeded admin for PeerLink.', true, true, now())
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name,
    bio = excluded.bio,
    onboarded = excluded.onboarded,
    is_admin = excluded.is_admin,
    updated_at = excluded.updated_at;

  delete from public.user_skills where user_id in (sid, aid);

  insert into public.user_skills (user_id, skill, kind) values
    (sid, 'JavaScript', 'teach'),
    (sid, 'Calculus', 'teach'),
    (sid, 'React', 'learn'),
    (sid, 'SQL', 'learn'),
    (aid, 'React', 'teach'),
    (aid, 'SQL', 'teach'),
    (aid, 'JavaScript', 'learn'),
    (aid, 'Calculus', 'learn');
end
$$;
