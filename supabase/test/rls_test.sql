-- Database behaviour tests. Each block raises an exception on failure.
-- Runs after supabase/seed/*.sql (6 sample lessons, 2 premium, all published).

create or replace function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  if uid is null then
    perform set_config('role', 'anon', false);
    perform set_config('request.jwt.claim.sub', '', false);
  else
    perform set_config('role', 'authenticated', false);
    perform set_config('request.jwt.claim.sub', uid::text, false);
  end if;
end $$;

create or replace function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', msg; end if;
  raise notice 'ok - %', msg;
end $$;

-- Fixtures (as superuser)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'reader@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', 'subscriber@example.com');
insert into subscriptions (user_id, product_id, status, expires_at)
  values ('00000000-0000-0000-0000-0000000000b2', 'wisdom_plus_monthly', 'active', now() + interval '20 days');
insert into lessons (slug, book_id, title, status)
  select 'unreviewed-draft', id, 'Draft only', 'draft' from books where slug = 'bhagavad-gita';

-- 1. Anonymous reader
select pg_temp.as_user(null);
select pg_temp.check((select count(*) from lesson_cards) = 6, 'anon sees 6 published lesson cards');
select pg_temp.check((select count(*) from lessons) = 0, 'anon cannot read lessons table directly');
select pg_temp.check((select count(*) from verses) = 701, 'anon can read all 701 source verses');
select pg_temp.check(
  (get_lesson('bhagavad-gita-2-47-en') ->> 'locked')::boolean = false
  and get_lesson('bhagavad-gita-2-47-en') ->> 'modern_application' is not null,
  'free lesson is fully readable by anon');
select pg_temp.check(
  get_lesson('bhagavad-gita-2-47-en') #>> '{verse,translation,source,license}' = 'original_work',
  'lesson carries translation source attribution');
select pg_temp.check(
  (get_lesson('bhagavad-gita-6-5-en') ->> 'locked')::boolean = true
  and get_lesson('bhagavad-gita-6-5-en') ->> 'modern_application' is null
  and get_lesson('bhagavad-gita-6-5-en') ->> 'simple_meaning' is not null,
  'premium lesson is locked for anon: teaser only');
select pg_temp.check(get_lesson('unreviewed-draft') is null, 'draft lessons are invisible to readers');
select pg_temp.check(get_daily_lesson() = 'bhagavad-gita-2-47-en', 'daily lesson resolves');
select pg_temp.check(get_lesson('bhagavad-gita-2-47-en') ->> 'next_slug' = 'bhagavad-gita-2-63-en', 'next lesson link follows book order');

-- 2. Signed-in reader without subscription
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.check((get_lesson('bhagavad-gita-6-5-en') ->> 'locked')::boolean, 'premium locked for free user');
insert into bookmarks (user_id, lesson_id) select '00000000-0000-0000-0000-0000000000a1', id from lesson_cards where slug = 'bhagavad-gita-2-47-en';
insert into journal_entries (user_id, body) values ('00000000-0000-0000-0000-0000000000a1', 'My private reflection');
insert into user_progress (user_id, lesson_id, completed_at) select '00000000-0000-0000-0000-0000000000a1', id, now() from lesson_cards where slug = 'bhagavad-gita-2-47-en';
select pg_temp.check((select count(*) from bookmarks) = 1, 'user sees own bookmark');
do $$ begin
  insert into bookmarks (user_id, lesson_id) select '00000000-0000-0000-0000-0000000000b2', id from lesson_cards limit 1;
  raise exception 'FAILED: could bookmark as another user';
exception when insufficient_privilege then raise notice 'ok - cannot write rows for another user';
end $$;
do $$ begin
  insert into subscriptions (user_id, product_id, status) values ('00000000-0000-0000-0000-0000000000a1', 'x', 'active');
  raise exception 'FAILED: client could grant itself a subscription';
exception when insufficient_privilege then raise notice 'ok - client cannot write subscriptions';
end $$;
do $$ begin
  update profiles set is_editor = true where id = '00000000-0000-0000-0000-0000000000a1';
  raise exception 'FAILED: user made themselves an editor';
exception when insufficient_privilege then raise notice 'ok - user cannot promote self to editor';
end $$;
update lessons set title = 'hacked';
select pg_temp.check(not exists (select 1 from lesson_cards where title = 'hacked'), 'readers cannot edit lessons');

-- 3. Another user cannot see that data
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check((select count(*) from journal_entries) = 0, 'journal entries are private');
select pg_temp.check((select count(*) from bookmarks) = 0, 'bookmarks are private');
select pg_temp.check(not (get_lesson('bhagavad-gita-6-5-en') ->> 'locked')::boolean
  and get_lesson('bhagavad-gita-6-5-en') ->> 'modern_application' is not null, 'subscriber unlocks premium lesson');

-- 4. Editor workflow
select pg_temp.as_user('00000000-0000-0000-0000-00000000ed17');
select pg_temp.check((select count(*) from lessons) = 7, 'editor sees drafts too');
update lessons set simple_meaning = simple_meaning || ' (edited)' where slug = 'bhagavad-gita-3-21-en';
select pg_temp.check(
  (select status = 'in_review' and version = 2 from lessons where slug = 'bhagavad-gita-3-21-en'),
  'editing a published lesson sends it back to review and bumps version');
select pg_temp.check(
  exists (select 1 from lesson_reviews r join lessons l on l.id = r.lesson_id
          where l.slug = 'bhagavad-gita-3-21-en' and r.to_status = 'in_review'),
  'status change is logged');
do $$ begin
  update lessons set status = 'published', reviewed_by = auth.uid(), reviewed_at = now() where slug = 'unreviewed-draft';
  raise exception 'FAILED: draft jumped straight to published';
exception when check_violation then raise notice 'ok - draft cannot skip review and approval';
end $$;
update lessons set status = 'in_review' where slug = 'unreviewed-draft';
update lessons set status = 'approved' where slug = 'unreviewed-draft';
do $$ begin
  update lessons set status = 'published', reviewed_by = null, reviewed_at = null where slug = 'unreviewed-draft';
  raise exception 'FAILED: published without review';
exception when check_violation then raise notice 'ok - cannot publish without a reviewer';
end $$;
update lessons set status = 'published', reviewed_by = auth.uid(), reviewed_at = now() where slug = 'unreviewed-draft';
select pg_temp.check((select status = 'published' and published_at is not null from lessons where slug = 'unreviewed-draft'),
  'draft -> review -> approved -> published works for an editor');

-- 5. Account deletion removes personal data
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select delete_my_account();
reset role;
select pg_temp.check(not exists (select 1 from journal_entries where user_id = '00000000-0000-0000-0000-0000000000a1')
  and not exists (select 1 from profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'account deletion cascades to personal data');
