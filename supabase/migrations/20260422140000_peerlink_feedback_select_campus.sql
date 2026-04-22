-- Allow any signed-in user to read feedback rows (needed for public profile
-- averages and “recent reviews” on peer profiles, not just rows you sent/received).
drop policy if exists "fb_select" on public.feedback;
create policy "fb_select" on public.feedback for select to authenticated using (true);
