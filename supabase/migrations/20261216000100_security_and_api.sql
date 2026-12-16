-- Row level security, helper functions and the read API used by the app.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_editor from profiles where id = auth.uid()), false);
$$;

create or replace function public.has_entitlement(p_user uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from subscriptions s
    where s.user_id = p_user
      and s.status in ('active', 'in_grace_period', 'canceled')  -- canceled = still paid until expiry
      and (s.expires_at is null or s.expires_at > now())
  );
$$;

-- Keep updated_at fresh and bump version when editorial content changes.
create or replace function public.touch_lesson() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  -- Editors must follow the workflow (mirrors packages/shared/src/workflow.ts).
  -- Service-role jobs (auth.uid() is null) may set any status.
  if auth.uid() is not null and new.status is distinct from old.status and not (old.status, new.status) in (
      ('draft','in_review'), ('in_review','approved'), ('in_review','rejected'), ('in_review','draft'),
      ('approved','published'), ('approved','in_review'), ('published','archived'),
      ('rejected','draft'), ('archived','draft')) then
    raise exception 'Lesson cannot move from % to %', old.status, new.status using errcode = 'check_violation';
  end if;
  if (new.title, new.context, new.simple_meaning, new.deeper_meaning, new.modern_application,
      new.reflection_question, new.audio_script)
     is distinct from
     (old.title, old.context, old.simple_meaning, old.deeper_meaning, old.modern_application,
      old.reflection_question, old.audio_script) then
    new.version := old.version + 1;
    -- Edited published content must go back through review.
    if old.status = 'published' and new.status = 'published' then
      new.status := 'in_review';
      new.published_at := null;
    end if;
  end if;
  if new.status = 'published' and old.status <> 'published' then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger lessons_touch before update on lessons
  for each row execute function public.touch_lesson();

-- Audit every status change.
create or replace function public.log_lesson_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into lesson_reviews (lesson_id, reviewer_id, from_status, to_status, notes)
    values (new.id, auth.uid(), old.status, new.status, new.review_notes);
  end if;
  return new;
end $$;
create trigger lessons_status_log after update on lessons
  for each row execute function public.log_lesson_status();

-- Create a profile for each new auth user.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email))
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table sources               enable row level security;
alter table traditions            enable row level security;
alter table books                 enable row level security;
alter table sections              enable row level security;
alter table verses                enable row level security;
alter table translations          enable row level security;
alter table lessons               enable row level security;
alter table interpretations       enable row level security;
alter table lesson_related_verses enable row level security;
alter table lesson_reviews        enable row level security;
alter table topics                enable row level security;
alter table lesson_topics         enable row level security;
alter table audio_assets          enable row level security;
alter table daily_verses          enable row level security;
alter table learning_paths        enable row level security;
alter table learning_path_items   enable row level security;
alter table pipeline_runs         enable row level security;
alter table profiles              enable row level security;
alter table user_progress         enable row level security;
alter table bookmarks             enable row level security;
alter table journal_entries       enable row level security;
alter table lesson_feedback       enable row level security;
alter table subscriptions         enable row level security;

-- Public reference data: anyone may read; editors may write.
do $$
declare t text;
begin
  foreach t in array array['sources','traditions','sections','verses','translations','topics'] loop
    execute format('create policy %I on %I for select using (true)', t || '_read', t);
    execute format('create policy %I on %I for all using (public.is_editor()) with check (public.is_editor())', t || '_editor', t);
  end loop;
end $$;

-- Books: readers see published books; editors see everything.
create policy books_read on books for select using (status = 'published' or public.is_editor());
create policy books_editor on books for all using (public.is_editor()) with check (public.is_editor());

-- Lessons are NOT directly readable by readers (premium fields would leak).
-- Readers use the lesson_cards view and get_lesson() below.
create policy lessons_editor on lessons for all using (public.is_editor()) with check (public.is_editor());

-- Editorial-only tables.
do $$
declare t text;
begin
  foreach t in array array['lesson_reviews','pipeline_runs'] loop
    execute format('create policy %I on %I for all using (public.is_editor()) with check (public.is_editor())', t || '_editor', t);
  end loop;
end $$;

-- Tables tied to a lesson: readable when the lesson is published.
create policy lesson_topics_read on lesson_topics for select using (
  exists (select 1 from lessons l where l.id = lesson_id and l.status = 'published'));
create policy lesson_topics_editor on lesson_topics for all using (public.is_editor()) with check (public.is_editor());

create policy related_read on lesson_related_verses for select using (
  exists (select 1 from lessons l where l.id = lesson_id and l.status = 'published'));
create policy related_editor on lesson_related_verses for all using (public.is_editor()) with check (public.is_editor());

create policy interpretations_read on interpretations for select using (
  exists (select 1 from lessons l where l.id = lesson_id and l.status = 'published'
          and (not l.is_premium or public.has_entitlement())));
create policy interpretations_editor on interpretations for all using (public.is_editor()) with check (public.is_editor());

create policy audio_read on audio_assets for select using (
  status = 'published' and exists (
    select 1 from lessons l where l.id = lesson_id and l.status = 'published'
      and (not l.is_premium or public.has_entitlement())));
create policy audio_editor on audio_assets for all using (public.is_editor()) with check (public.is_editor());

create policy daily_read on daily_verses for select using (
  exists (select 1 from lessons l where l.id = lesson_id and l.status = 'published'));
create policy daily_editor on daily_verses for all using (public.is_editor()) with check (public.is_editor());

create policy paths_read on learning_paths for select using (status = 'published' or public.is_editor());
create policy paths_editor on learning_paths for all using (public.is_editor()) with check (public.is_editor());
create policy path_items_read on learning_path_items for select using (
  exists (select 1 from learning_paths p where p.id = path_id and p.status = 'published'));
create policy path_items_editor on learning_path_items for all using (public.is_editor()) with check (public.is_editor());

-- Personal data: owner only. Journal entries are private by default.
create policy profiles_self_read on profiles for select using (id = auth.uid() or public.is_editor());
create policy profiles_self_update on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_editor = public.is_editor());

do $$
declare t text;
begin
  foreach t in array array['user_progress','bookmarks','journal_entries','lesson_feedback'] loop
    execute format('create policy %I on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_owner', t);
  end loop;
end $$;

-- Subscriptions: users can read their own; only the service role writes.
create policy subscriptions_self_read on subscriptions for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Reader API
-- ---------------------------------------------------------------------------

-- Teaser data for lists (Home, Explore, Discover). No premium body text.
create view lesson_cards with (security_invoker = false) as
  select l.id, l.slug, l.title, l.language, l.book_id, b.slug as book_slug, b.title as book_title,
         v.ref, s.title as section_title, l.estimated_minutes, l.is_premium, l.sort_order,
         left(coalesce(l.simple_meaning, ''), 180) as teaser,
         array(select t.slug from lesson_topics lt join topics t on t.id = lt.topic_id
               where lt.lesson_id = l.id order by t.sort_order) as topic_slugs
  from lessons l
  join books b on b.id = l.book_id and b.status = 'published'
  left join verses v on v.id = l.verse_id
  left join sections s on s.id = v.section_id
  where l.status = 'published';
grant select on lesson_cards to anon, authenticated;

-- Full lesson. Premium fields are withheld unless the caller is entitled.
create or replace function public.get_lesson(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  l lessons;
  unlocked boolean;
  result jsonb;
begin
  select * into l from lessons where slug = p_slug and status = 'published';
  if not found then return null; end if;
  unlocked := not l.is_premium or has_entitlement(auth.uid());

  select jsonb_build_object(
    'id', l.id, 'slug', l.slug, 'title', l.title, 'language', l.language,
    'is_premium', l.is_premium, 'locked', not unlocked,
    'estimated_minutes', l.estimated_minutes, 'version', l.version,
    'book', jsonb_build_object('slug', b.slug, 'title', b.title, 'section_label', b.section_label, 'is_selection', b.is_selection),
    'verse', case when v.id is null then null else jsonb_build_object(
        'ref', v.ref, 'section', s.title,
        'original_text', v.original_text, 'transliteration', v.transliteration,
        'original_source', (select jsonb_build_object('title', src.title, 'edition', src.edition, 'license', src.license)
                            from sources src where src.id = v.original_source_id),
        'translation', (select jsonb_build_object('text', t.text, 'language', t.language,
                                  'source', jsonb_build_object('title', ts.title, 'translator', ts.translator, 'year', ts.year, 'license', ts.license))
                        from translations t join sources ts on ts.id = t.source_id
                        where t.verse_id = v.id and t.language = l.language
                        order by t.is_primary desc limit 1)) end,
    'context', l.context,
    'simple_meaning', l.simple_meaning,
    'deeper_meaning', case when unlocked then l.deeper_meaning end,
    'modern_application', case when unlocked then l.modern_application end,
    'reflection_question', case when unlocked then l.reflection_question end,
    'audio', case when unlocked then (
        select jsonb_agg(jsonb_build_object('kind', a.kind, 'storage_path', a.storage_path, 'duration_seconds', a.duration_seconds))
        from audio_assets a where a.lesson_id = l.id and a.status = 'published') end,
    'topics', (select coalesce(jsonb_agg(jsonb_build_object('slug', tp.slug, 'name', tp.name) order by tp.sort_order), '[]')
               from lesson_topics lt join topics tp on tp.id = lt.topic_id where lt.lesson_id = l.id),
    'prev_slug', (select p.slug from lessons p where p.book_id = l.book_id and p.status = 'published'
                  and p.language = l.language and p.sort_order < l.sort_order order by p.sort_order desc limit 1),
    'next_slug', (select n.slug from lessons n where n.book_id = l.book_id and n.status = 'published'
                  and n.language = l.language and n.sort_order > l.sort_order order by n.sort_order asc limit 1)
  ) into result
  from books b
  left join verses v on v.id = l.verse_id
  left join sections s on s.id = v.section_id
  where b.id = l.book_id and b.status = 'published';

  return result;
end $$;
grant execute on function public.get_lesson(text) to anon, authenticated;

-- Today's lesson, falling back to a deterministic pick from free published lessons.
create or replace function public.get_daily_lesson(p_day date default current_date)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select l.slug from daily_verses d join lessons l on l.id = d.lesson_id
      where d.day = p_day and l.status = 'published'),
    (select slug from (
       select l.slug, row_number() over (order by l.slug) - 1 as rn, count(*) over () as n
       from lessons l where l.status = 'published' and not l.is_premium) x
     where rn = (p_day - date '2026-01-01') % greatest(n, 1))
  );
$$;
grant execute on function public.get_daily_lesson(date) to anon, authenticated;

-- In-app account deletion (Play policy). Cascades remove all personal data.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;
