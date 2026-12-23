begin;

do $$
declare
  alice text := gen_random_uuid()::text;
  bob text := gen_random_uuid()::text;
  charlie text := gen_random_uuid()::text;
  denied boolean := false;
begin
  insert into public.profiles (id, username, username_normalized) values
    (alice, 'test_' || left(alice, 8), 'test_' || left(alice, 8)),
    (bob, 'test_' || left(bob, 8), 'test_' || left(bob, 8)),
    (charlie, 'test_' || left(charlie, 8), 'test_' || left(charlie, 8));

  perform set_config('request.jwt.claims', json_build_object('sub', alice, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  insert into public.member_likes (liker_id, liked_id) values (alice, bob) on conflict do nothing;
  insert into public.member_likes (liker_id, liked_id) values (alice, bob) on conflict do nothing;
  if (select count(*) from public.member_likes where liker_id = alice and liked_id = bob) <> 1 then
    raise exception 'Sender cannot read like or duplicate inserted';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', bob, 'role', 'authenticated')::text, true);
  if not exists (
    select 1 from public.member_likes l join public.profiles p on p.id = l.liker_id
    where l.liked_id = bob and p.id = alice
  ) then
    raise exception 'Recipient cannot read incoming profile';
  end if;
  insert into public.follows (follower_id, followed_id) values (bob, alice);
  if not exists (select 1 from public.follows where follower_id = bob and followed_id = alice) then
    raise exception 'Follow not visible';
  end if;
  delete from public.follows where follower_id = bob and followed_id = alice;
  if exists (select 1 from public.follows where follower_id = bob and followed_id = alice) then
    raise exception 'Unfollow failed';
  end if;
  insert into public.member_likes (liker_id, liked_id) values (bob, alice);
  if (select count(*) from public.member_likes
      where (liker_id = alice and liked_id = bob) or (liker_id = bob and liked_id = alice)) <> 2 then
    raise exception 'Mutual likes not visible';
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', charlie, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.member_likes where liker_id = alice and liked_id = bob) then
    raise exception 'Unrelated member can read like';
  end if;
  begin
    insert into public.member_likes (liker_id, liked_id) values (alice, charlie);
  exception when insufficient_privilege then
    denied := true;
  end;
  if not denied then
    raise exception 'Forged like was allowed';
  end if;
  denied := false;
  begin
    insert into public.member_likes (liker_id, liked_id) values (charlie, charlie);
  exception when insufficient_privilege or check_violation then
    denied := true;
  end;
  if not denied then
    raise exception 'Self like was allowed';
  end if;
  execute 'reset role';
end;
$$;

rollback;
