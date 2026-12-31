alter table public.profiles
  add column if not exists interests text[] not null default '{}';

create or replace function public.search_profiles(p_query text, p_limit integer default 50)
returns setof public.profiles
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select p.*
  from public.profiles p
  where p.id <> auth.uid()::text
    and length(btrim(coalesce(p_query, ''))) > 0
    and (
      strpos(lower(p.username), lower(btrim(p_query))) > 0
      or strpos(lower(coalesce(array_to_string(p.interests, ' '), '')), lower(btrim(p_query))) > 0
    )
  order by p.username
  limit greatest(coalesce(p_limit, 50), 1);
$$;