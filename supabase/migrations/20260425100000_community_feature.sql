-- Community: campus feed — posts, comments, likes
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  category text not null default 'general' check (category in ('general', 'help', 'study', 'event')),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index idx_community_posts_created on public.community_posts (created_at desc);

create table public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index idx_community_comments_post on public.community_comments (post_id, created_at);

create table public.community_likes (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index idx_community_likes_post on public.community_likes (post_id);

alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_likes enable row level security;

create policy "cpost_select" on public.community_posts for select to authenticated using (true);
create policy "cpost_insert" on public.community_posts for insert to authenticated with check (author_id = auth.uid());
create policy "cpost_update" on public.community_posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "cpost_delete" on public.community_posts for delete to authenticated using (author_id = auth.uid());

create policy "ccom_select" on public.community_comments for select to authenticated using (true);
create policy "ccom_insert" on public.community_comments for insert to authenticated with check (author_id = auth.uid());
create policy "ccom_delete" on public.community_comments for delete to authenticated using (author_id = auth.uid());

create policy "clike_select" on public.community_likes for select to authenticated using (true);
create policy "clike_insert" on public.community_likes for insert to authenticated with check (user_id = auth.uid());
create policy "clike_delete" on public.community_likes for delete to authenticated using (user_id = auth.uid());

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_posts'
     ) then
    execute 'alter publication supabase_realtime add table public.community_posts';
  end if;
end $$;
