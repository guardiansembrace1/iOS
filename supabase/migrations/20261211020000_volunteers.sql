-- Volunteers: the only people, besides admins, who sign in.
--
-- Anyone can apply without an account. An admin approves the application, or
-- adds someone directly, and the person is invited to set a password.

-- Sits between user and admin. 'user' now means "has an account but may not use
-- it". The new value cannot be named elsewhere in this file, because Postgres
-- does not allow using it in the transaction that adds it.
alter type public.app_role add value if not exists 'volunteer' before 'admin';

-- Applications ----------------------------------------------------------------

create table public.volunteer_requests (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null,
  email        text not null,
  phone        text,
  reason       text not null,
  availability text not null,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at   timestamptz not null default now(),
  reviewed_by  uuid references auth.users (id) on delete set null,
  reviewed_at  timestamptz,
  -- Keyed hash of the sender's IP address, for rate limiting only.
  source_hash  text
);

create index volunteer_requests_status_idx on public.volunteer_requests (status, created_at);
create index volunteer_requests_source_idx on public.volunteer_requests (source_hash, created_at);

alter table public.volunteer_requests enable row level security;

create policy "Admins can read applications"
  on public.volunteer_requests for select to authenticated
  using ((select public.has_role('admin')));

-- Applications arrive through the volunteer-apply function, which uses the
-- service role, and change only through review_volunteer_request().
revoke all on public.volunteer_requests from anon, authenticated;
grant select on public.volunteer_requests to authenticated;
grant all on public.volunteer_requests to service_role;

create function public.review_volunteer_request(request_id uuid, decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Only admins can review applications.' using errcode = '42501';
  end if;
  if decision not in ('approved', 'declined') then
    raise exception 'Unknown decision.' using errcode = 'P0001';
  end if;

  update public.volunteer_requests
  set status = decision, reviewed_by = auth.uid(), reviewed_at = now()
  where id = request_id;
end;
$$;

-- Roles -----------------------------------------------------------------------

-- Admins can now add and remove volunteers. Anything involving an admin still
-- needs a super admin.
create or replace function public.set_user_role(target uuid, new_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_role_of_target public.app_role;
begin
  -- Taken before any check, so that two super admins demoting each other at the
  -- same moment cannot leave nobody in charge.
  lock table public.user_roles in share row exclusive mode;

  select coalesce((select r.role from public.user_roles r where r.user_id = target), 'user')
  into current_role_of_target;

  if not public.has_role('admin') then
    raise exception 'Only admins can change roles.' using errcode = '42501';
  end if;
  if (new_role >= 'admin' or current_role_of_target >= 'admin')
     and not public.has_role('super_admin') then
    raise exception 'Only super admins can change who is an admin.' using errcode = '42501';
  end if;

  if new_role <> 'super_admin' and not exists (
    select 1 from public.user_roles r
    where r.role = 'super_admin' and r.user_id <> target
  ) and current_role_of_target = 'super_admin' then
    raise exception 'There must always be at least one super admin.' using errcode = 'P0001';
  end if;

  insert into public.user_roles as r (user_id, role, granted_by)
  values (target, new_role, auth.uid())
  on conflict (user_id) do update
    set role = excluded.role, granted_by = excluded.granted_by, updated_at = now();
end;
$$;

-- Lets the volunteer-invite function tell a new person from an existing account.
create function public.find_account(p_email text)
returns table (id uuid, role public.app_role, confirmed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, coalesce(r.role, 'user'), u.email_confirmed_at is not null
  from auth.users u
  left join public.user_roles r on r.user_id = u.id
  where lower(u.email) = lower(trim(p_email));
$$;

revoke execute on function public.review_volunteer_request from public, anon;
grant execute on function public.review_volunteer_request to authenticated;
revoke execute on function public.find_account from public, anon, authenticated;
grant execute on function public.find_account to service_role;
