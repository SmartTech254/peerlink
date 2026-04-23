-- Enable realtime for like/comment counts to sync the feed (same pattern as community_posts)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_likes'
     ) then
    execute 'alter publication supabase_realtime add table public.community_likes';
  end if;
end $$;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_comments'
     ) then
    execute 'alter publication supabase_realtime add table public.community_comments';
  end if;
end $$;
