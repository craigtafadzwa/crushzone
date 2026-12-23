create table if not exists public.member_likes (
  liker_id text not null references public.profiles(id) on delete cascade,
  liked_id text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (liker_id, liked_id),
  check (liker_id <> liked_id)
);

create index if not exists member_likes_liked_id_idx on public.member_likes(liked_id);

alter table public.member_likes enable row level security;

drop policy if exists "Members can read their likes" on public.member_likes;
create policy "Members can read their likes"
  on public.member_likes for select to authenticated
  using (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() in (liker_id, liked_id)
  );

drop policy if exists "Members can like others" on public.member_likes;
create policy "Members can like others"
  on public.member_likes for insert to authenticated
  with check (
    public.is_verified_crushzone_user()
    and liker_id = public.firebase_user_id()
    and liker_id <> liked_id
  );

grant select, insert on public.member_likes to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'member_likes'
  ) then
    alter publication supabase_realtime add table public.member_likes;
  end if;
end;
$$;
