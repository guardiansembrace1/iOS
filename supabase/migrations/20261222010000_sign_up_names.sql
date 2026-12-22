-- Anyone can now make an account. The name they type at sign-up arrives in
-- the user's metadata, so copy it onto their profile.
--
-- Metadata is typed by the person signing up, so only the name is used, and
-- it is trimmed and cut to 80 characters. Roles never come from here: a new
-- account has no user_roles row, which means the "user" role.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), '')
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
