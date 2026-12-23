create table public.short_videos (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  caption text not null default '' check (char_length(caption) <= 240),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  check (
    cardinality(string_to_array(storage_path, '/')) = 2
    and split_part(storage_path, '/', 1) = owner_id
    and left(split_part(storage_path, '/', 2), char_length(id) + 1) = id || '.'
  )
);

create index short_videos_created_at_idx on public.short_videos(created_at desc);

alter table public.short_videos enable row level security;

grant select, insert, delete on public.short_videos to authenticated;

create policy "Verified members can view Shorts"
  on public.short_videos for select to authenticated
  using (public.is_verified_crushzone_user());
create policy "Members can post their own Shorts"
  on public.short_videos for insert to authenticated
  with check (
    public.is_verified_crushzone_user()
    and owner_id = public.firebase_user_id()
  );
create policy "Members can delete their own Shorts"
  on public.short_videos for delete to authenticated
  using (
    public.is_verified_crushzone_user()
    and owner_id = public.firebase_user_id()
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'short-videos',
  'short-videos',
  false,
  52428800,
  array['video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Verified members can view Short videos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'short-videos'
    and public.is_verified_crushzone_user()
  );
create policy "Members can upload their own Short videos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'short-videos'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );
create policy "Members can delete their own Short videos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'short-videos'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );