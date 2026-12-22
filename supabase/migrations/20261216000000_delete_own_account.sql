-- "Delete my account" in Profile. Apple requires apps with accounts to have it.

create function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;

  -- The same lock as set_user_role, so two super admins cannot both leave.
  lock table public.user_roles in share row exclusive mode;
  if public.has_role('super_admin') and not exists (
    select 1 from public.user_roles r where r.role = 'super_admin' and r.user_id <> me
  ) then
    raise exception 'You are the only super admin. Make someone else a super admin first.'
      using errcode = 'P0001';
  end if;

  delete from public.shift_signups s where s.user_id = me;
  delete from public.volunteer_requests r
  where lower(r.email) = (select lower(u.email) from auth.users u where u.id = me);

  -- These tables were made in the dashboard. They keep what this person wrote or
  -- reviewed, and would stop the account from being deleted.
  if to_regclass('public.news_posts') is not null then
    update public.news_posts set created_by = null where created_by = me;
  end if;
  if to_regclass('public.volunteer_applications') is not null then
    update public.volunteer_applications set reviewed_by = null where reviewed_by = me;
  end if;

  -- Takes the profile, role, notes and sessions with it.
  delete from auth.users u where u.id = me;
end;
$$;

revoke execute on function public.delete_own_account from public, anon;
grant execute on function public.delete_own_account to authenticated;
