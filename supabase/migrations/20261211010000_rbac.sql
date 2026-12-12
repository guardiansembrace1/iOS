-- Role-based access: user, admin, super_admin.
--
-- Roles have their own table instead of using profiles.role, because people can
-- update their own profiles row from the app. Nothing a browser sends can write
-- to this table; the only way in is set_user_role(), which checks the caller.
--
-- profiles.role is left alone. It still records who is an approved volunteer.

-- Lowest first: roles are compared with >=, so each includes those below it.
create type public.app_role as enum ('user', 'admin', 'super_admin');

-- Having no row means 'user', so new sign-ups need no trigger.
create table public.user_roles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

create policy "People can read their own role"
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

-- The check to use in other tables' policies, for example:
--   create policy "Admins can read applications" on volunteer_applications
--     for select to authenticated using ((select public.has_role('admin')));
create function public.has_role(minimum public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
     and coalesce(
           (select role from public.user_roles where user_id = auth.uid()),
           'user'::public.app_role
         ) >= minimum;
$$;

-- The people list. Admins and above. A function, because email addresses live
-- in auth.users, which the app cannot read.
create function public.list_people(search text default '', max_rows int default 50)
returns table (id uuid, email text, full_name text, role public.app_role)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Only admins can see the people list.' using errcode = '42501';
  end if;

  return query
    select u.id,
           u.email::text,
           u.raw_user_meta_data ->> 'full_name',
           coalesce(r.role, 'user'::public.app_role) as person_role
    from auth.users u
    left join public.user_roles r on r.user_id = u.id
    where strpos(
            lower(concat_ws(' ', u.email, u.raw_user_meta_data ->> 'full_name')),
            lower(trim(search))
          ) > 0
       or trim(search) = ''
    order by person_role desc, u.email
    limit least(greatest(max_rows, 1), 200);
end;
$$;

-- Changes someone's role. Super admins only.
create function public.set_user_role(target uuid, new_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Taken before any check, so that two super admins demoting each other at the
  -- same moment cannot leave nobody in charge.
  lock table public.user_roles in share row exclusive mode;

  if not public.has_role('super_admin') then
    raise exception 'Only super admins can change roles.' using errcode = '42501';
  end if;

  if new_role <> 'super_admin' and not exists (
    select 1 from public.user_roles r
    where r.role = 'super_admin' and r.user_id <> target
  ) then
    raise exception 'There must always be at least one super admin.' using errcode = 'P0001';
  end if;

  insert into public.user_roles as r (user_id, role, granted_by)
  values (target, new_role, auth.uid())
  on conflict (user_id) do update
    set role = excluded.role, granted_by = excluded.granted_by, updated_at = now();
end;
$$;

revoke execute on function public.has_role      from public, anon;
revoke execute on function public.list_people   from public, anon;
revoke execute on function public.set_user_role from public, anon;
grant execute on function public.has_role      to authenticated, service_role;
grant execute on function public.list_people   to authenticated;
grant execute on function public.set_user_role to authenticated;
