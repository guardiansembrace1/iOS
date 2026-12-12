-- Serve: admins post opportunities and volunteers take them.
--
-- Both tables were first made in the Supabase dashboard, so this works whether
-- or not they are already there.

create table if not exists public.volunteer_opportunities (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  description     text,
  location        text,
  starts_at       timestamptz,
  ends_at         timestamptz,
  -- How many people are needed in total. Null means no limit.
  slots_available integer
);

create table if not exists public.shift_signups (
  id             uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.volunteer_opportunities (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade
);

alter table public.volunteer_opportunities enable row level security;
alter table public.shift_signups enable row level security;

-- Policies made in the dashboard may follow the old profiles.role, and policies
-- add up, so any that stayed would keep letting people in.
do $$
declare
  old record;
begin
  for old in
    select policyname, tablename from pg_catalog.pg_policies
    where schemaname = 'public' and tablename in ('volunteer_opportunities', 'shift_signups')
  loop
    execute format('drop policy %I on public.%I', old.policyname, old.tablename);
  end loop;
end;
$$;

create policy "Admins can read opportunities"
  on public.volunteer_opportunities for select to authenticated
  using ((select public.has_role('admin')));
create policy "Admins can post opportunities"
  on public.volunteer_opportunities for insert to authenticated
  with check ((select public.has_role('admin')));
create policy "Admins can edit opportunities"
  on public.volunteer_opportunities for update to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

-- Everything else goes through the functions below.
revoke all on public.volunteer_opportunities, public.shift_signups from anon, authenticated;
grant select, insert, update on public.volunteer_opportunities to authenticated;
grant all on public.volunteer_opportunities, public.shift_signups to service_role;

-- What is coming up, soonest first. Shows how many places are taken, not by whom.
create function public.list_opportunities()
returns table (
  id uuid, title text, description text, location text,
  starts_at timestamptz, ends_at timestamptz, slots_available integer,
  taken integer, mine boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role('volunteer') then
    raise exception 'Serving is for volunteers.' using errcode = '42501';
  end if;

  return query
    select o.id, o.title::text, o.description::text, o.location::text,
           o.starts_at, o.ends_at, o.slots_available,
           (select count(distinct s.user_id)::integer from public.shift_signups s
            where s.opportunity_id = o.id),
           exists (select 1 from public.shift_signups s
                   where s.opportunity_id = o.id and s.user_id = auth.uid())
    from public.volunteer_opportunities o
    -- Kept for a day, so admins can still see who signed up.
    where o.starts_at is null or coalesce(o.ends_at, o.starts_at) > now() - interval '1 day'
    order by o.starts_at nulls last, o.title;
end;
$$;

create function public.take_opportunity(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  opportunity public.volunteer_opportunities;
begin
  if not public.has_role('volunteer') then
    raise exception 'Serving is for volunteers.' using errcode = '42501';
  end if;

  -- Locked, so two people cannot both take the last place.
  select * into opportunity from public.volunteer_opportunities o where o.id = target for update;
  if not found then
    raise exception 'This opportunity was removed.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.shift_signups s
             where s.opportunity_id = target and s.user_id = auth.uid()) then
    return;
  end if;
  if coalesce(opportunity.ends_at, opportunity.starts_at) < now() then
    raise exception 'This opportunity is over.' using errcode = 'P0001';
  end if;
  if (select count(distinct s.user_id) from public.shift_signups s where s.opportunity_id = target)
     >= opportunity.slots_available then
    raise exception 'All the places have been taken.' using errcode = 'P0001';
  end if;

  insert into public.shift_signups (opportunity_id, user_id) values (target, auth.uid());
end;
$$;

create function public.leave_opportunity(target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.shift_signups where opportunity_id = target and user_id = auth.uid();
$$;

-- Who signed up. Admins and above.
create function public.list_signups(target uuid)
returns table (id uuid, full_name text, email text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Only admins can see who signed up.' using errcode = '42501';
  end if;

  return query
    select u.id, u.raw_user_meta_data ->> 'full_name', u.email::text
    from auth.users u
    where exists (select 1 from public.shift_signups s
                  where s.opportunity_id = target and s.user_id = u.id)
    order by 2, 3;
end;
$$;

create function public.delete_opportunity(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('admin') then
    raise exception 'Only admins can delete opportunities.' using errcode = '42501';
  end if;
  -- Sign-ups first, in case the existing table does not cascade.
  delete from public.shift_signups where opportunity_id = target;
  delete from public.volunteer_opportunities o where o.id = target;
end;
$$;

revoke execute on function
  public.list_opportunities, public.take_opportunity, public.leave_opportunity,
  public.list_signups, public.delete_opportunity
from public, anon;
grant execute on function
  public.list_opportunities, public.take_opportunity, public.leave_opportunity,
  public.list_signups, public.delete_opportunity
to authenticated;
