-- Ask: text pools, their searchable passages, and rate limiting.
--
-- A pool is one tradition's corpus. Adding another is data only: insert a row
-- in `pools` and its passages in `chunks`. Nothing here is specific to the KJV.

create schema if not exists extensions;
create extension if not exists vector with schema extensions;

-- Pools ----------------------------------------------------------------------

create table public.pools (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  description text not null default '',
  -- Off until ingestion finishes, so a half-loaded pool is never searched.
  is_active   boolean not null default false
);

-- Passages -------------------------------------------------------------------

create table public.chunks (
  id        uuid primary key default gen_random_uuid(),
  pool_id   uuid not null references public.pools (id) on delete cascade,
  ref       text not null,
  text      text not null,
  embedding extensions.vector(384) not null,
  -- metadata.chapter_ref ("John 3") is what chapter lookups use. The rest is
  -- up to each pool.
  metadata  jsonb not null default '{}'::jsonb,
  -- Lets ingestion upsert. Also serves lookups by pool_id.
  unique (pool_id, ref)
);

create index chunks_chapter_idx on public.chunks (pool_id, (metadata ->> 'chapter_ref'));

-- There is deliberately no approximate (HNSW/IVFFlat) index. Those filter by
-- pool after searching, so they can miss passages from the selected pools. An
-- exact scan of a Bible-sized pool (about 8,000 rows) is fast and misses none.

-- Nearest passages within the given pools, best first. Inactive pools are
-- skipped even when asked for.
create function public.match_chunks(
  query_embedding extensions.vector(384),
  pool_ids        uuid[],
  match_count     int,
  min_similarity  float
)
returns table (
  id         uuid,
  pool_id    uuid,
  ref        text,
  text       text,
  metadata   jsonb,
  similarity float
)
language sql
stable
set search_path = public, extensions
as $$
  select c.id, c.pool_id, c.ref, c.text, c.metadata,
         1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c
  join public.pools p on p.id = c.pool_id and p.is_active
  where c.pool_id = any (pool_ids)
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit least(greatest(match_count, 0), 50);
$$;

-- Rate limiting --------------------------------------------------------------

-- One row per caller per window. `subject` is a user id or a keyed hash of an
-- IP address, never the address itself. Questions are not stored anywhere.
create table public.ask_rate_limits (
  subject      text not null,
  window_start timestamptz not null,
  hits         int not null default 1,
  primary key (subject, window_start)
);

create index ask_rate_limits_window_idx on public.ask_rate_limits (window_start);

-- Counts one request and says whether it is within the limit. The upsert is
-- atomic, so parallel requests cannot slip past it.
create function public.consume_ask_quota(
  p_subject        text,
  p_limit          int,
  p_window_seconds int
)
returns table (allowed boolean, retry_after_seconds int)
language plpgsql
set search_path = public
as $$
declare
  v_start timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_hits int;
begin
  insert into public.ask_rate_limits as r (subject, window_start)
  values (p_subject, v_start)
  on conflict (subject, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Occasional clean-up, so the table needs no scheduled job.
  if random() < 0.01 then
    delete from public.ask_rate_limits
    where window_start < now() - interval '1 day';
  end if;

  return query select
    v_hits <= p_limit,
    greatest(
      1,
      ceil(extract(epoch from v_start + make_interval(secs => p_window_seconds) - now()))::int
    );
end;
$$;

-- Access ---------------------------------------------------------------------

alter table public.pools enable row level security;
alter table public.chunks enable row level security;
alter table public.ask_rate_limits enable row level security;

create policy "Anyone can read pools"  on public.pools  for select using (true);
create policy "Anyone can read chunks" on public.chunks for select using (true);
-- No write policies, and none at all on ask_rate_limits: the service role
-- bypasses RLS and everyone else is refused.

-- Explicit grants, because defaults differ between Supabase projects.
revoke all on public.pools, public.chunks, public.ask_rate_limits from anon, authenticated;
grant select on public.pools, public.chunks to anon, authenticated;
grant all on public.pools, public.chunks, public.ask_rate_limits to service_role;

grant execute on function public.match_chunks to anon, authenticated, service_role;
revoke execute on function public.consume_ask_quota from public, anon, authenticated;
grant execute on function public.consume_ask_quota to service_role;
