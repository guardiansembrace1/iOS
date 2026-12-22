-- Ask now needs an account, and each person gets a number of questions a day,
-- with a smaller number for any one verse or passage. The day starts at
-- midnight in the time zone the function passes in.
--
-- Both counts live in ask_rate_limits with the day's start as the window:
--   day:<user id>              every question that day
--   verse:<user id>:<passage>  questions about one passage that day

drop function if exists public.consume_ask_quota(text, int, int);

create function public.consume_ask_questions(
  p_user        uuid,
  p_passage     text,
  p_day_limit   int,
  p_verse_limit int,
  p_time_zone   text
)
returns table (allowed boolean, limit_reached text, retry_after_seconds int)
language plpgsql
set search_path = public
as $$
declare
  v_local_day timestamp := date_trunc('day', now() at time zone p_time_zone);
  v_start     timestamptz := v_local_day at time zone p_time_zone;
  v_retry     int := greatest(1, ceil(extract(epoch from
                 ((v_local_day + interval '1 day') at time zone p_time_zone) - now()))::int);
  v_hits      int;
begin
  -- The passage is checked first, so a refused passage question does not use
  -- up one of the day's questions.
  if p_passage is not null then
    insert into ask_rate_limits as r (subject, window_start)
    values ('verse:' || p_user || ':' || lower(btrim(p_passage)), v_start)
    on conflict (subject, window_start) do update set hits = r.hits + 1
    returning r.hits into v_hits;
    if v_hits > p_verse_limit then
      return query select false, 'verse', v_retry;
      return;
    end if;
  end if;

  insert into ask_rate_limits as r (subject, window_start)
  values ('day:' || p_user, v_start)
  on conflict (subject, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Occasional clean-up, so the table needs no scheduled job.
  if random() < 0.01 then
    delete from ask_rate_limits where window_start < now() - interval '2 days';
  end if;

  if v_hits > p_day_limit then
    return query select false, 'day', v_retry;
  else
    return query select true, null::text, 0;
  end if;
end;
$$;

revoke execute on function public.consume_ask_questions from public, anon, authenticated;
grant execute on function public.consume_ask_questions to service_role;
