alter table public.messages
  add column reply_to_message_id text references public.messages(id) on delete set null;

drop function if exists public.send_chat_message(text, text, text, jsonb, text);

create or replace function public.send_chat_message(
  message_id text,
  conversation_id text,
  message_text text,
  message_attachment jsonb,
  message_summary text,
  message_reply_to_id text default null
)
returns public.messages
language plpgsql
security invoker
set search_path = public
as $$
declare
  user_id text := public.firebase_user_id();
  target_conversation_id text := conversation_id;
  recipient_id text;
  inserted_message public.messages;
begin
  if not public.is_conversation_member(target_conversation_id) then
    raise exception 'Conversation access denied';
  end if;
  if char_length(coalesce(message_text, '')) > 2000
    or (coalesce(message_text, '') = '' and message_attachment is null) then
    raise exception 'Message is empty or too long';
  end if;
  if message_reply_to_id is not null and not exists (
    select 1
    from public.messages original
    where original.id = message_reply_to_id
      and original.conversation_id = target_conversation_id
  ) then
    raise exception 'Reply target is not in this conversation';
  end if;
  if message_attachment is not null and (
    message_attachment ->> 'path' is null
    or cardinality(string_to_array(message_attachment ->> 'path', '/')) <> 4
    or split_part(message_attachment ->> 'path', '/', 1) <> target_conversation_id
    or split_part(message_attachment ->> 'path', '/', 2) <> message_id
    or split_part(message_attachment ->> 'path', '/', 3) <> user_id
    or split_part(message_attachment ->> 'path', '/', 4) not like 'file.%'
  ) then
    raise exception 'Attachment path is invalid';
  end if;

  perform set_config('app.allow_chat_message_insert', 'on', true);
  insert into public.messages (
    id, conversation_id, sender_id, text, attachment, reply_to_message_id
  )
  values (
    message_id,
    target_conversation_id,
    user_id,
    coalesce(message_text, ''),
    message_attachment,
    message_reply_to_id
  )
  returning * into inserted_message;

  perform set_config('app.allow_conversation_summary', 'on', true);
  perform set_config('app.allow_unread_counts', 'on', true);

  select member_id into recipient_id
  from unnest((select c.members from public.conversations c where c.id = target_conversation_id))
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
  where c.id = target_conversation_id
    and user_id = any(c.members);

  return inserted_message;
end;
$$;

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
    or new.reply_to_message_id is distinct from old.reply_to_message_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Message identity, reply, and attachments cannot be changed';
  end if;
  return new;
end;
$$;

revoke all on function public.send_chat_message(text, text, text, jsonb, text, text) from public, anon;
grant execute on function public.send_chat_message(text, text, text, jsonb, text, text) to authenticated;