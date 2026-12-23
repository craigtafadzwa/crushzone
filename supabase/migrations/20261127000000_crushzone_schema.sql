create extension if not exists pgcrypto;

create or replace function public.firebase_user_id()
returns text
language sql
stable
as $$
  select coalesce(auth.uid()::text, '');
$$;

create or replace function public.is_verified_crushzone_user()
returns boolean
language sql
stable
as $$
  select auth.uid() is not null;
$$;

create table public.profiles (
  id text primary key,
  username text not null check (char_length(username) between 3 and 20),
  username_normalized text not null unique,
  photo_url text,
  updated_at timestamptz not null default now()
);

create table public.follows (
  follower_id text not null references public.profiles(id) on delete cascade,
  followed_id text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);

create index follows_followed_id_idx on public.follows(followed_id);

create table public.conversations (
  id text primary key,
  members text[] not null check (
    cardinality(members) = 2
    and members[1] is not null
    and members[2] is not null
    and members[1] <> members[2]
  ),
  usernames jsonb not null default '{}'::jsonb,
  last_message text not null default '',
  last_message_id text,
  last_message_sender_id text,
  last_message_at timestamptz,
  unread_counts jsonb not null default '{}'::jsonb,
  last_read_at jsonb not null default '{}'::jsonb,
  last_delivered_at jsonb not null default '{}'::jsonb,
  archived_by jsonb not null default '{}'::jsonb,
  pinned_by jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_members_idx on public.conversations using gin(members);
create index conversations_updated_at_idx on public.conversations(updated_at desc);

create table public.messages (
  id text primary key,
  conversation_id text not null references public.conversations(id) on delete cascade,
  sender_id text not null references public.profiles(id),
  text text not null default '' check (char_length(text) <= 2000),
  attachment jsonb,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  check (text <> '' or attachment is not null)
);

create index messages_conversation_created_idx
  on public.messages(conversation_id, created_at desc);

create table public.stories (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  owner_name text not null check (char_length(owner_name) between 1 and 80),
  owner_photo_url text not null default '',
  caption text not null default '' check (char_length(caption) <= 240),
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
    check (expires_at > created_at and expires_at <= created_at + interval '25 hours')
);

create index stories_expires_at_idx on public.stories(expires_at desc);

create or replace function public.validate_story_storage_path()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  filename text := split_part(new.storage_path, '/', 2);
begin
  if cardinality(string_to_array(new.storage_path, '/')) <> 2
    or split_part(new.storage_path, '/', 1) <> new.owner_id
    or left(filename, char_length(new.id) + 1) <> (new.id || '.') then
    raise exception 'Story storage path must belong to its owner and story';
  end if;
  return new;
end;
$$;

create trigger stories_storage_path_guard
before insert on public.stories
for each row execute function public.validate_story_storage_path();

create table public.calls (
  id text primary key,
  conversation_id text not null references public.conversations(id) on delete cascade,
  caller_id text not null references public.profiles(id),
  callee_id text not null references public.profiles(id),
  caller_name text not null,
  caller_photo_url text not null default '',
  callee_name text not null,
  callee_photo_url text not null default '',
  call_type text not null check (call_type in ('audio', 'video')),
  offer jsonb not null,
  answer jsonb,
  status text not null check (status in ('ringing', 'accepted', 'declined', 'cancelled', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (caller_id <> callee_id)
);

create index calls_callee_status_idx on public.calls(callee_id, status);
create index calls_updated_at_idx on public.calls(updated_at);

create table public.call_candidates (
  id text primary key,
  call_id text not null references public.calls(id) on delete cascade,
  side text not null check (side in ('caller', 'callee')),
  candidate jsonb not null,
  created_at timestamptz not null default now()
);

create index call_candidates_call_side_idx on public.call_candidates(call_id, side);

create table if not exists public.featured_shorts (
  pexels_id bigint primary key,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.featured_shorts (pexels_id, sort_order)
values (2499611, 0)
on conflict (pexels_id) do nothing;

create or replace function public.is_conversation_member(conversation_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_verified_crushzone_user()
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and public.firebase_user_id() = any(c.members)
    );
$$;

create or replace function public.update_conversation_user_state(
  p_conversation_id text,
  p_state text,
  p_value boolean default false
)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
begin
  if not public.is_conversation_member(p_conversation_id) then
    raise exception 'Conversation access denied';
  end if;

  case p_state
    when 'archive' then
      update public.conversations
      set archived_by = jsonb_set(
        coalesce(archived_by, '{}'::jsonb), array[user_id], to_jsonb(p_value), true
      )
      where id = p_conversation_id;
    when 'pin' then
      update public.conversations
      set pinned_by = jsonb_set(
        coalesce(pinned_by, '{}'::jsonb), array[user_id], to_jsonb(p_value), true
      )
      where id = p_conversation_id;
    when 'read' then
      update public.conversations
      set last_read_at = jsonb_set(
            coalesce(last_read_at, '{}'::jsonb), array[user_id], to_jsonb(now()), true
          ),
          unread_counts = jsonb_set(
            coalesce(unread_counts, '{}'::jsonb), array[user_id], '0'::jsonb, true
          )
      where id = p_conversation_id;
    when 'delivered' then
      update public.conversations
      set last_delivered_at = jsonb_set(
        coalesce(last_delivered_at, '{}'::jsonb), array[user_id], to_jsonb(now()), true
      )
      where id = p_conversation_id;
    else
      raise exception 'Invalid conversation state action';
  end case;
  return true;
end;
$$;

create or replace function public.prevent_conversation_membership_changes()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
begin
  if new.id is distinct from old.id
    or new.members is distinct from old.members
    or new.usernames is distinct from old.usernames
    or new.created_at is distinct from old.created_at then
    raise exception 'Conversation identity, membership, and usernames cannot be changed';
  end if;
  if (new.archived_by - user_id) is distinct from (old.archived_by - user_id)
    or (new.pinned_by - user_id) is distinct from (old.pinned_by - user_id)
    or (new.last_read_at - user_id) is distinct from (old.last_read_at - user_id)
    or (new.last_delivered_at - user_id) is distinct from (old.last_delivered_at - user_id) then
    raise exception 'Members can only update their own conversation preferences';
  end if;
  if (new.unread_counts - user_id) is distinct from (old.unread_counts - user_id)
    and current_setting('app.allow_unread_counts', true) is distinct from 'on' then
    raise exception 'Members cannot change another member unread count';
  end if;
  if (
    new.last_message,
    new.last_message_id,
    new.last_message_sender_id,
    new.last_message_at
  ) is distinct from (
    old.last_message,
    old.last_message_id,
    old.last_message_sender_id,
    old.last_message_at
  ) and current_setting('app.allow_conversation_summary', true) is distinct from 'on' then
    raise exception 'Message summaries must be updated through messaging actions';
  end if;
  return new;
end;
$$;

create trigger conversations_membership_immutable
before update on public.conversations
for each row execute function public.prevent_conversation_membership_changes();

create or replace function public.prevent_message_identity_changes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id
    or new.conversation_id is distinct from old.conversation_id
    or new.sender_id is distinct from old.sender_id
    or new.attachment is distinct from old.attachment
    or new.created_at is distinct from old.created_at then
    raise exception 'Message identity and attachments cannot be changed';
  end if;
  return new;
end;
$$;

create trigger messages_identity_immutable
before update on public.messages
for each row execute function public.prevent_message_identity_changes();

create or replace function public.guard_call_updates()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
begin
  if new.id is distinct from old.id
    or new.conversation_id is distinct from old.conversation_id
    or new.caller_id is distinct from old.caller_id
    or new.callee_id is distinct from old.callee_id
    or new.caller_name is distinct from old.caller_name
    or new.caller_photo_url is distinct from old.caller_photo_url
    or new.callee_name is distinct from old.callee_name
    or new.callee_photo_url is distinct from old.callee_photo_url
    or new.call_type is distinct from old.call_type
    or new.offer is distinct from old.offer
    or new.created_at is distinct from old.created_at then
    raise exception 'Call identity and offer cannot be changed';
  end if;
  if new.answer is distinct from old.answer
    and not (
      user_id = old.callee_id
      and old.status = 'ringing'
      and new.status = 'accepted'
      and old.answer is null
    ) then
    raise exception 'Only the callee can submit an answer while accepting a call';
  end if;
  if new.status is distinct from old.status then
    if not (
      (user_id = old.caller_id and old.status = 'ringing' and new.status = 'cancelled')
      or (user_id = old.callee_id and old.status = 'ringing' and new.status in ('accepted', 'declined'))
      or (user_id in (old.caller_id, old.callee_id) and old.status = 'accepted' and new.status = 'ended')
    ) then
      raise exception 'Invalid call status transition';
    end if;
  end if;
  return new;
end;
$$;

create trigger calls_update_guard
before update on public.calls
for each row execute function public.guard_call_updates();

create or replace function public.create_or_open_conversation(
  partner_id text,
  current_username text
)
returns public.conversations
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  user_id text := auth.uid()::text;
  conversation_id text;
  partner_username text;
  caller_username text;
  result public.conversations;
  member_ids text[];
begin
  if user_id is null or user_id = '' then
    raise exception 'A verified sign-in is required';
  end if;
  if partner_id is null or partner_id = user_id then
    raise exception 'Choose another CrushZone member';
  end if;

  select p.username into caller_username
  from public.profiles p
  where p.id = user_id;
  if caller_username is null then
    raise exception 'Your CrushZone profile is not ready';
  end if;

  select p.username into partner_username
  from public.profiles p
  where p.id = partner_id;
  if partner_username is null then
    raise exception 'CrushZone member not found';
  end if;

  member_ids := array(
    select member_id
    from unnest(array[user_id, partner_id]) as members(member_id)
    order by member_id collate "C"
  );
  conversation_id := member_ids[1] || '_' || member_ids[2];

  insert into public.conversations (
    id, members, usernames, unread_counts, last_read_at, last_delivered_at,
    archived_by, pinned_by
  )
  values (
    conversation_id,
    member_ids,
    jsonb_build_object(user_id, caller_username, partner_id, partner_username),
    jsonb_build_object(user_id, 0, partner_id, 0),
    '{}'::jsonb,
    '{}'::jsonb,
    '{}'::jsonb,
    '{}'::jsonb
  )
  on conflict (id) do nothing;

  select c.* into result
  from public.conversations c
  where c.id = conversation_id
    and user_id = any(c.members);
  return result;
end;
$$;

create or replace function public.send_chat_message(
  message_id text,
  conversation_id text,
  message_text text,
  message_attachment jsonb,
  message_summary text
)
returns public.messages
language plpgsql
security invoker
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
  recipient_id text;
  inserted_message public.messages;
begin
  if not public.is_conversation_member(conversation_id) then
    raise exception 'Conversation access denied';
  end if;
  if char_length(coalesce(message_text, '')) > 2000
    or (coalesce(message_text, '') = '' and message_attachment is null) then
    raise exception 'Message is empty or too long';
  end if;
  if message_attachment is not null and (
    message_attachment ->> 'path' is null
    or cardinality(string_to_array(message_attachment ->> 'path', '/')) <> 4
    or split_part(message_attachment ->> 'path', '/', 1) <> conversation_id
    or split_part(message_attachment ->> 'path', '/', 2) <> message_id
    or split_part(message_attachment ->> 'path', '/', 3) <> user_id
    or split_part(message_attachment ->> 'path', '/', 4) not like 'file.%'
  ) then
    raise exception 'Attachment path is invalid';
  end if;

  perform set_config('app.allow_chat_message_insert', 'on', true);
  insert into public.messages (
    id, conversation_id, sender_id, text, attachment
  )
  values (
    message_id, conversation_id, user_id, coalesce(message_text, ''), message_attachment
  )
  returning * into inserted_message;

  perform set_config('app.allow_conversation_summary', 'on', true);
  perform set_config('app.allow_unread_counts', 'on', true);

  select member_id into recipient_id
  from unnest((select c.members from public.conversations c where c.id = conversation_id))
    as member_rows(member_id)
  where member_rows.member_id <> user_id;

  update public.conversations c
  set last_message = message_summary,
      last_message_id = message_id,
      last_message_sender_id = user_id,
      last_message_at = now(),
      unread_counts = jsonb_set(
        coalesce(c.unread_counts, '{}'::jsonb),
        array[recipient_id],
        to_jsonb(coalesce((c.unread_counts ->> recipient_id)::integer, 0) + 1),
        true
      ),
      updated_at = now()
  where c.id = conversation_id
    and user_id = any(c.members);

  return inserted_message;
end;
$$;

create or replace function public.edit_chat_message(
  p_message_id text,
  p_message_text text
)
returns public.messages
language plpgsql
security invoker
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
  target_message public.messages;
begin
  if char_length(trim(coalesce(p_message_text, ''))) = 0
    or char_length(p_message_text) > 2000 then
    raise exception 'Message is empty or too long';
  end if;

  select m.* into target_message
  from public.messages m
  where m.id = p_message_id
    and m.sender_id = user_id
    and public.is_conversation_member(m.conversation_id)
  for update;
  if not found then
    raise exception 'Message not found or access denied';
  end if;

  update public.messages
  set text = trim(p_message_text), edited_at = now()
  where id = p_message_id
  returning * into target_message;

  if exists (
    select 1 from public.conversations c
    where c.id = target_message.conversation_id
      and c.last_message_id = p_message_id
  ) then
    perform set_config('app.allow_conversation_summary', 'on', true);
    update public.conversations
    set last_message = trim(p_message_text), updated_at = now()
    where id = target_message.conversation_id;
  end if;
  return target_message;
end;
$$;

create or replace function public.delete_chat_message(p_message_id text)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
  target_message public.messages;
begin
  select m.* into target_message
  from public.messages m
  where m.id = p_message_id
    and m.sender_id = user_id
    and public.is_conversation_member(m.conversation_id)
  for update;
  if not found then
    raise exception 'Message not found or access denied';
  end if;

  delete from public.messages where id = p_message_id;
  if exists (
    select 1 from public.conversations c
    where c.id = target_message.conversation_id
      and c.last_message_id = p_message_id
  ) then
    perform set_config('app.allow_conversation_summary', 'on', true);
    update public.conversations
    set last_message = 'Message deleted',
        last_message_id = null,
        last_message_sender_id = user_id,
        updated_at = now()
    where id = target_message.conversation_id;
  end if;
  return true;
end;
$$;

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.stories enable row level security;
alter table public.calls enable row level security;
alter table public.call_candidates enable row level security;
alter table public.featured_shorts enable row level security;

create policy "Verified CrushZone members can browse profiles"
  on public.profiles for select
  using (public.is_verified_crushzone_user());
create policy "Members can create their own profile"
  on public.profiles for insert
  with check (public.is_verified_crushzone_user() and id = public.firebase_user_id());
create policy "Members can update their own profile"
  on public.profiles for update
  using (public.is_verified_crushzone_user() and id = public.firebase_user_id())
  with check (public.is_verified_crushzone_user() and id = public.firebase_user_id());

create policy "Members can read their follows"
  on public.follows for select
  using (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() in (follower_id, followed_id)
  );
create policy "Members can follow others"
  on public.follows for insert
  with check (
    public.is_verified_crushzone_user()
    and follower_id = public.firebase_user_id()
    and follower_id <> followed_id
  );
create policy "Members can unfollow"
  on public.follows for delete
  using (public.is_verified_crushzone_user() and follower_id = public.firebase_user_id());

create policy "Conversation members can read conversations"
  on public.conversations for select
  using (public.is_conversation_member(id));
create policy "Members can create conversations"
  on public.conversations for insert
  with check (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() = any(members)
    and cardinality(members) = 2
  );
create policy "Conversation members can update conversations"
  on public.conversations for update
  using (public.is_conversation_member(id))
  with check (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() = any(members)
  );

create policy "Conversation members can read messages"
  on public.messages for select
  using (public.is_conversation_member(conversation_id));
create policy "Members can send their own messages"
  on public.messages for insert
  with check (
    public.is_conversation_member(conversation_id)
    and sender_id = public.firebase_user_id()
    and current_setting('app.allow_chat_message_insert', true) = 'on'
  );
create policy "Authors can edit their own messages"
  on public.messages for update
  using (
    public.is_conversation_member(conversation_id)
    and sender_id = public.firebase_user_id()
  )
  with check (
    public.is_conversation_member(conversation_id)
    and sender_id = public.firebase_user_id()
  );
create policy "Authors can delete their own messages"
  on public.messages for delete
  using (
    public.is_conversation_member(conversation_id)
    and sender_id = public.firebase_user_id()
  );

create policy "Members can read active stories"
  on public.stories for select
  using (public.is_verified_crushzone_user() and expires_at > now());
create policy "Members can create their stories"
  on public.stories for insert
  with check (public.is_verified_crushzone_user() and owner_id = public.firebase_user_id());
create policy "Members can delete their stories"
  on public.stories for delete
  using (public.is_verified_crushzone_user() and owner_id = public.firebase_user_id());

create policy "Call members can read calls"
  on public.calls for select
  using (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() in (caller_id, callee_id)
  );
create policy "Conversation members can start calls"
  on public.calls for insert
  with check (
    public.is_verified_crushzone_user()
    and caller_id = public.firebase_user_id()
    and public.is_conversation_member(conversation_id)
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and callee_id = any(c.members)
    )
  );
create policy "Call participants can update signaling"
  on public.calls for update
  using (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() in (caller_id, callee_id)
  )
  with check (
    public.is_verified_crushzone_user()
    and public.firebase_user_id() in (caller_id, callee_id)
  );

create policy "Call members can read ICE candidates"
  on public.call_candidates for select
  using (
    public.is_verified_crushzone_user()
    and exists (
      select 1 from public.calls c
      where c.id = call_id
        and public.firebase_user_id() in (c.caller_id, c.callee_id)
    )
  );
create policy "Participants can publish their ICE candidates"
  on public.call_candidates for insert
  with check (
    public.is_verified_crushzone_user()
    and exists (
      select 1 from public.calls c
      where c.id = call_id
        and (
          (side = 'caller' and c.caller_id = public.firebase_user_id())
          or (side = 'callee' and c.callee_id = public.firebase_user_id())
        )
    )
  );

create policy "Verified members can read featured shorts"
  on public.featured_shorts for select
  using (public.is_verified_crushzone_user());

revoke all on function public.create_or_open_conversation(text, text) from public, anon;
grant execute on function public.create_or_open_conversation(text, text) to authenticated;
grant execute on function public.update_conversation_user_state(text, text, boolean) to anon, authenticated;
grant execute on function public.send_chat_message(text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.edit_chat_message(text, text) to anon, authenticated;
grant execute on function public.delete_chat_message(text) to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('profile-pictures', 'profile-pictures', true, 5242880),
  ('chat-attachments', 'chat-attachments', false, 26214400),
  ('stories', 'stories', false, 26214400)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

create policy "Members can upload own profile photos"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'profile-pictures'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp', 'gif')
  );
create policy "Members can list own profile photos"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'profile-pictures'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );
create policy "Members can replace own profile photos"
  on storage.objects for update to anon, authenticated
  using (
    bucket_id = 'profile-pictures'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  )
  with check (
    bucket_id = 'profile-pictures'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );
create policy "Members can delete own profile photos"
  on storage.objects for delete to anon, authenticated
  using (
    bucket_id = 'profile-pictures'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );

create policy "Conversation members can read attachments"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'chat-attachments'
    and public.is_verified_crushzone_user()
    and exists (
      select 1
      from public.conversations c
      where c.id = (storage.foldername(name))[1]
        and public.firebase_user_id() = any(c.members)
    )
  );
create policy "Members can upload own conversation attachments"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'chat-attachments'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[3] = public.firebase_user_id()
    and exists (
      select 1
      from public.conversations c
      where c.id = (storage.foldername(name))[1]
        and public.firebase_user_id() = any(c.members)
    )
    and lower(storage.extension(name)) in (
      'jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'webm', 'mov',
      'mp3', 'm4a', 'ogg', 'wav', 'pdf', 'txt', 'doc', 'docx',
      'xls', 'xlsx', 'ppt', 'pptx', 'rtf'
    )
  );
create policy "Members can delete own conversation attachments"
  on storage.objects for delete to anon, authenticated
  using (
    bucket_id = 'chat-attachments'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[3] = public.firebase_user_id()
    and exists (
      select 1
      from public.conversations c
      where c.id = (storage.foldername(name))[1]
        and public.firebase_user_id() = any(c.members)
    )
  );

create policy "Members can read active story media"
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'stories'
    and public.is_verified_crushzone_user()
    and exists (
      select 1
      from public.stories s
      where s.storage_path = name
        and s.owner_id = (storage.foldername(name))[1]
        and s.expires_at > now()
    )
  );
create policy "Members can upload own story media"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'stories'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );
create policy "Members can delete own story media"
  on storage.objects for delete to anon, authenticated
  using (
    bucket_id = 'stories'
    and public.is_verified_crushzone_user()
    and (storage.foldername(name))[1] = public.firebase_user_id()
  );

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'follows', 'conversations', 'messages', 'stories',
    'calls', 'call_candidates'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;
