-- Wisdom app: core content model.
-- Content is data-driven: any tradition/book/section hierarchy can be added
-- without changing the app. AI drafts never reach readers until an editor
-- moves a lesson to status 'published'.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type content_status as enum ('draft', 'in_review', 'approved', 'published', 'rejected', 'archived');
create type license_kind as enum ('public_domain', 'licensed', 'original_work', 'unknown');
create type audio_kind as enum ('narration', 'recitation');

-- ---------------------------------------------------------------------------
-- Licence register: every text, translation and recording points to a source.
-- ---------------------------------------------------------------------------
create table sources (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  title           text not null,
  author          text,
  translator      text,
  edition         text,
  publisher       text,
  year            int,
  language        text not null,               -- BCP-47, e.g. 'sa', 'en', 'hi'
  license         license_kind not null default 'unknown',
  license_notes   text,
  url             text,
  verified_by     text,
  verified_at     date,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Library hierarchy
-- ---------------------------------------------------------------------------
create table traditions (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  description text,
  sort_order  int not null default 0
);

create table books (
  id                 uuid primary key default gen_random_uuid(),
  tradition_id       uuid not null references traditions(id) on delete restrict,
  slug               text not null unique,
  title              text not null,
  subtitle           text,
  introduction       text,
  historical_context text,
  attribution        text,                    -- author/tradition attribution where established
  original_language  text not null,
  section_label      text not null default 'Chapter',  -- Chapter, Kanda, Parva, Book...
  is_selection       boolean not null default false,   -- curated selections, not complete coverage
  status             content_status not null default 'draft',
  sort_order         int not null default 0,
  created_at         timestamptz not null default now()
);

create table sections (
  id          uuid primary key default gen_random_uuid(),
  book_id     uuid not null references books(id) on delete cascade,
  parent_id   uuid references sections(id) on delete cascade,  -- e.g. Testament > Book > Chapter
  number      int,
  slug        text not null,
  title       text not null,
  summary     text,
  sort_order  int not null default 0,
  unique (book_id, slug)
);

create table verses (
  id                 uuid primary key default gen_random_uuid(),
  book_id            uuid not null references books(id) on delete cascade,
  section_id         uuid not null references sections(id) on delete cascade,
  ref                text not null,           -- structured reference, e.g. '2.47', 'John 3:16'
  number             int,
  original_text      text not null,
  transliteration    text,
  original_source_id uuid references sources(id),
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  unique (book_id, ref)
);

create table translations (
  id          uuid primary key default gen_random_uuid(),
  verse_id    uuid not null references verses(id) on delete cascade,
  language    text not null,
  text        text not null,
  source_id   uuid not null references sources(id),
  is_primary  boolean not null default false,
  unique (verse_id, source_id)
);
create unique index translations_one_primary_per_lang
  on translations (verse_id, language) where is_primary;

-- ---------------------------------------------------------------------------
-- Lessons: the core product unit. One verse (or passage) + explanation in one
-- language. Fields mirror the editorial template.
-- ---------------------------------------------------------------------------
create table lessons (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique,
  book_id              uuid not null references books(id) on delete cascade,
  verse_id             uuid references verses(id) on delete set null,
  language             text not null default 'en',
  title                text not null,          -- framed as a human situation
  context              text,                   -- what is happening in the passage
  simple_meaning       text,
  deeper_meaning       text,                   -- traditional/philosophical understanding
  modern_application   text,                   -- clearly labelled modern application
  reflection_question  text,
  audio_script         text,
  estimated_minutes    int not null default 4,
  is_premium           boolean not null default false,
  status               content_status not null default 'draft',
  version              int not null default 1,
  generated_by         text,                   -- e.g. 'pipeline:claude-opus-5-5' or 'human'
  pipeline_run_id      uuid,
  review_notes         text,
  reviewed_by          uuid,
  reviewed_at          timestamptz,
  published_at         timestamptz,
  sort_order           int not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint published_needs_review check (
    status <> 'published' or (reviewed_by is not null and reviewed_at is not null)
  )
);
create index lessons_book_status on lessons (book_id, status, sort_order);

-- Different Perspectives (later feature): leadership, relationships, etc.
create table interpretations (
  id           uuid primary key default gen_random_uuid(),
  lesson_id    uuid not null references lessons(id) on delete cascade,
  perspective  text not null,
  is_traditional boolean not null default false,  -- established interpretation vs modern lens
  body         text not null,
  source_id    uuid references sources(id),
  sort_order   int not null default 0
);

create table lesson_related_verses (
  lesson_id uuid not null references lessons(id) on delete cascade,
  verse_id  uuid not null references verses(id) on delete cascade,
  note      text,
  primary key (lesson_id, verse_id)
);

create table lesson_reviews (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references lessons(id) on delete cascade,
  reviewer_id uuid,
  from_status content_status not null,
  to_status   content_status not null,
  notes       text,
  created_at  timestamptz not null default now()
);

-- Life situations ("I am afraid of failure").
create table topics (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  situation   text not null,                  -- first-person prompt shown in Discover
  icon        text,
  sort_order  int not null default 0
);

create table lesson_topics (
  lesson_id uuid not null references lessons(id) on delete cascade,
  topic_id  uuid not null references topics(id) on delete cascade,
  primary key (lesson_id, topic_id)
);

create table audio_assets (
  id                uuid primary key default gen_random_uuid(),
  lesson_id         uuid not null references lessons(id) on delete cascade,
  kind              audio_kind not null default 'narration',
  language          text not null,
  storage_path      text not null,            -- object key in storage/CDN
  duration_seconds  int,
  voice             text,
  provider          text,                     -- 'elevenlabs', 'human', ...
  source_id         uuid references sources(id),
  status            content_status not null default 'draft',
  created_at        timestamptz not null default now()
);

create table daily_verses (
  day        date primary key,
  lesson_id  uuid not null references lessons(id) on delete cascade
);

create table learning_paths (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  description text,
  days        int not null,
  is_premium  boolean not null default true,
  status      content_status not null default 'draft'
);

create table learning_path_items (
  path_id    uuid not null references learning_paths(id) on delete cascade,
  day        int not null,
  lesson_id  uuid not null references lessons(id) on delete cascade,
  primary key (path_id, day)
);

create table pipeline_runs (
  id          uuid primary key default gen_random_uuid(),
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  model       text,
  params      jsonb not null default '{}',
  stats       jsonb not null default '{}'
);

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  display_name        text,
  preferred_language  text not null default 'en',
  is_editor           boolean not null default false,
  created_at          timestamptz not null default now()
);

create table user_progress (
  user_id           uuid not null references auth.users(id) on delete cascade,
  lesson_id         uuid not null references lessons(id) on delete cascade,
  completed_at      timestamptz,
  listened_seconds  int not null default 0,
  last_opened_at    timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table bookmarks (
  user_id    uuid not null references auth.users(id) on delete cascade,
  lesson_id  uuid not null references lessons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  lesson_id  uuid references lessons(id) on delete set null,
  body       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table lesson_feedback (
  user_id    uuid not null references auth.users(id) on delete cascade,
  lesson_id  uuid not null references lessons(id) on delete cascade,
  rating     int not null check (rating between 1 and 5),
  comment    text,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Entitlements. Written only by the backend (service role) after server-side
-- Google Play purchase verification. Never trusted from the client.
create table subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  platform        text not null default 'google_play',
  product_id      text not null,
  purchase_token  text unique,
  status          text not null check (status in ('active','in_grace_period','on_hold','paused','canceled','expired','refunded')),
  expires_at      timestamptz,
  updated_at      timestamptz not null default now()
);
create index subscriptions_user on subscriptions (user_id);
