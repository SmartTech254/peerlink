-- PeerLink: database seed for test logins
--
-- THIS FILE DOES **NOT** RUN ON THE HOSTED (CLOUD) DATABASE.
-- Migrations are pushed; `seed.sql` only runs with the Supabase **CLI** after `supabase db reset`
-- or the first `supabase start` on your computer.
--
-- For **hosted** projects, use instead:
--   1) Add `SUPABASE_SERVICE_ROLE_KEY` to `.env` → `npm run seed:test-users`, OR
--   2) Create the two users in Dashboard → Authentication, then run `sync_test_users_in_dashboard.sql`
--      in the SQL editor (see that file in this folder).
--
-- Logins:
--   peerlink.student@test.edu  /  PeerLink-Student-Test2026!
--   peerlink.admin@test.edu    /  PeerLink-Admin-Test2026!

create extension if not exists pgcrypto;

do $$
declare
  student_id uuid := '11111111-1111-1111-1111-111111111101';
  admin_id   uuid := '11111111-1111-1111-1111-111111111102';
  identity_id uuid;
begin
  if not exists (select 1 from auth.users where id = student_id) then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      is_sso_user,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change,
      email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000',
      student_id,
      'authenticated',
      'authenticated',
      'peerlink.student@test.edu',
      crypt('PeerLink-Student-Test2026!', gen_salt('bf')),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', 'Test Student',
        'onboarded', true,
        'bio', 'I am a seeded test student for PeerLink.',
        'teach_skills', jsonb_build_array('JavaScript', 'Calculus'),
        'learn_skills', jsonb_build_array('React', 'SQL')
      ),
      false,
      false,
      now(),
      now(),
      '', '', '', ''
    );

    identity_id := gen_random_uuid();
    insert into auth.identities (
      id,
      user_id,
      provider_id,
      provider,
      identity_data,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      identity_id,
      student_id,
      'peerlink.student@test.edu',
      'email',
      jsonb_build_object('sub', student_id::text, 'email', 'peerlink.student@test.edu', 'email_verified', true, 'phone_verified', false),
      now(), now(), now()
    );
  end if;

  if not exists (select 1 from auth.users where id = admin_id) then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      is_sso_user,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change,
      email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000',
      admin_id,
      'authenticated',
      'authenticated',
      'peerlink.admin@test.edu',
      crypt('PeerLink-Admin-Test2026!', gen_salt('bf')),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', 'Test Admin',
        'onboarded', true,
        'bio', 'I am a seeded admin for PeerLink.',
        'teach_skills', jsonb_build_array('React', 'SQL'),
        'learn_skills', jsonb_build_array('JavaScript', 'Calculus')
      ),
      false,
      false,
      now(),
      now(),
      '', '', '', ''
    );

    identity_id := gen_random_uuid();
    insert into auth.identities (
      id,
      user_id,
      provider_id,
      provider,
      identity_data,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      identity_id,
      admin_id,
      'peerlink.admin@test.edu',
      'email',
      jsonb_build_object('sub', admin_id::text, 'email', 'peerlink.admin@test.edu', 'email_verified', true, 'phone_verified', false),
      now(), now(), now()
    );
  end if;

  -- Need both auth users for paired test data; trigger should have created profiles
  if (select count(*)::int from auth.users where id in (student_id, admin_id)) < 2 then
    return;
  end if;

  -- Trigger on_auth_user_created has upserted profiles; align columns for the app
  update public.profiles
  set
    full_name = 'Test Student',
    email = 'peerlink.student@test.edu',
    bio = 'I am a seeded test student for PeerLink.',
    onboarded = true,
    is_admin = false,
    updated_at = now()
  where id = student_id;

  update public.profiles
  set
    full_name = 'Test Admin',
    email = 'peerlink.admin@test.edu',
    bio = 'I am a seeded admin for PeerLink.',
    onboarded = true,
    is_admin = true,
    updated_at = now()
  where id = admin_id;

  delete from public.user_skills
  where user_id in (student_id, admin_id);

  insert into public.user_skills (user_id, skill, kind) values
    (student_id, 'JavaScript', 'teach'),
    (student_id, 'Calculus', 'teach'),
    (student_id, 'React', 'learn'),
    (student_id, 'SQL', 'learn'),
    (admin_id, 'React', 'teach'),
    (admin_id, 'SQL', 'teach'),
    (admin_id, 'JavaScript', 'learn'),
    (admin_id, 'Calculus', 'learn');
end
$$;
