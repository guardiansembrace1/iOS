-- Lets the app show the right "questions left today" as soon as Ask opens,
-- instead of only after the first question. Read-only, and only for the
-- signed-in person's own count.
--
-- The day is the same New York day the Ask function counts in
-- (TIME_ZONE in supabase/functions/ask/infrastructure/supabase-rate-limiter.ts).

create function public.ask_questions_used_today()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select hits
       from ask_rate_limits
      where subject = 'day:' || auth.uid()
        and window_start =
            date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York'),
    0)
$$;

revoke execute on function public.ask_questions_used_today from public, anon;
grant execute on function public.ask_questions_used_today to authenticated;
