-- DEV ONLY: publish the sample lessons so the app has something to show.
-- In production, lessons are published by an editor in the CMS.
begin;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000ed17', 'editor@example.com')
  on conflict do nothing;
update profiles set is_editor = true, display_name = 'Dev Editor' where id = '00000000-0000-0000-0000-00000000ed17';
update books set status = 'published' where slug = 'bhagavad-gita';
update lessons set status = 'published',
  reviewed_by = '00000000-0000-0000-0000-00000000ed17', reviewed_at = now(),
  is_premium = slug in ('bhagavad-gita-6-5-en', 'bhagavad-gita-6-35-en')
where book_id = (select id from books where slug = 'bhagavad-gita') and status = 'draft';
insert into daily_verses (day, lesson_id)
  select current_date, id from lessons where slug = 'bhagavad-gita-2-47-en' on conflict do nothing;
commit;
