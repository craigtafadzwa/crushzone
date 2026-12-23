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

revoke all on function public.create_or_open_conversation(text, text) from public, anon;
grant execute on function public.create_or_open_conversation(text, text) to authenticated;