-- Tidies the tables that were first made in the Supabase dashboard.
--
-- Their staff policies trusted profiles.role, which people could change on
-- their own profile row. They now use has_role('admin'), and profiles.role
-- cannot be changed from the app at all.

-- Profiles ---------------------------------------------------------------------

revoke update on public.profiles from anon, authenticated;
grant update (display_name, notification_opt_in) on public.profiles to authenticated;

drop policy if exists "users read own profile" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
create policy "People read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "People update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Makes the profile row for each new account. It only runs as a trigger.
alter function public.handle_new_user() set search_path = '';
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- What each person keeps ----------------------------------------------------------

drop policy if exists "users manage own notes" on public.notes;
create policy "People manage their own notes"
  on public.notes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "users manage own plan progress" on public.plan_progress;
create policy "People manage their own plan progress"
  on public.plan_progress for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Old applications ------------------------------------------------------------------

-- Applications now arrive in volunteer_requests. This table is kept for its
-- history: applicants can still read theirs, but nobody can add to it.
drop policy if exists "users manage own volunteer application" on public.volunteer_applications;
drop policy if exists "users submit volunteer application" on public.volunteer_applications;
drop policy if exists "staff manage volunteer applications" on public.volunteer_applications;
create policy "People read their own old application"
  on public.volunteer_applications for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('admin')));
create policy "Admins edit old applications"
  on public.volunteer_applications for update to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));
create policy "Admins delete old applications"
  on public.volunteer_applications for delete to authenticated
  using ((select public.has_role('admin')));

-- Content anyone can read and admins edit ----------------------------------------------

do $$
declare
  content record;
begin
  for content in
    select * from (values
      ('mission_content', 'staff manage mission content'),
      ('giving_catalog_items', 'staff manage giving catalog'),
      ('news_posts', 'staff manage news'),
      ('events', 'staff manage events')
    ) as t (tablename, old_policy)
  loop
    execute format('drop policy if exists %I on public.%I', content.old_policy, content.tablename);
    execute format(
      'create policy "Admins add" on public.%I for insert to authenticated
         with check ((select public.has_role(''admin'')))', content.tablename);
    execute format(
      'create policy "Admins edit" on public.%I for update to authenticated
         using ((select public.has_role(''admin''))) with check ((select public.has_role(''admin'')))',
      content.tablename);
    execute format(
      'create policy "Admins delete" on public.%I for delete to authenticated
         using ((select public.has_role(''admin'')))', content.tablename);
  end loop;
end;
$$;
