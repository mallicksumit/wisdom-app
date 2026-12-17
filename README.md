# Wisdom — one verse at a time

A learning app that helps people **read, listen to, understand and apply** ancient scripture to modern life, plus the **content pipeline** that produces its lessons.

Every lesson connects an original passage to a real human situation, in a fixed format: original text → transliteration → translation → context → simple meaning → traditional understanding → modern application → reflection → narrated audio → sources.

| Part | What it is | Where |
| --- | --- | --- |
| Mobile app | Expo / React Native, Android first | [`apps/mobile`](apps/mobile) |
| Editorial CMS | Next.js review queue and lesson editor | [`apps/cms`](apps/cms) |
| Content pipeline | Ingest source → Claude drafts → checks → CMS → audio → social | [`pipeline`](pipeline) |
| Backend | Supabase (Postgres, Auth, Storage), RLS, read API | [`supabase`](supabase) |
| Shared | Lesson template schema, topics, workflow | [`packages/shared`](packages/shared) |

## Quick start (no backend needed)

```bash
npm install
cd apps/mobile && npx expo start      # press "a" for Android, "w" for web
```

With no Supabase keys the app runs in **demo mode** on six sample Bhagavad Gita lessons bundled from `pipeline/samples`.

## Tests

```bash
npm test          # schema, editorial checks, pipeline (vitest)
npm run db:test   # migrations + seeds on a throwaway Postgres, 25 RLS/API checks
npm run typecheck
```

## Connect a real backend

Step-by-step with GitHub secrets: [docs/SETUP.md](docs/SETUP.md).


1. Create a Supabase project. Link it and apply migrations: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
2. Copy `.env.example` files and fill in keys (see each app's section below).
3. Load the Gita source text and drafts: `npm run pipeline -w pipeline -- upload bhagavad-gita` (see [pipeline/README.md](pipeline/README.md)).
4. Make yourself an editor: `update profiles set is_editor = true where id = '<your auth user id>';`
5. Review and publish lessons in the CMS: `npm run dev -w apps/cms` → http://localhost:3001

Local Supabase (`npx supabase start`, needs Docker) seeds the full Gita text plus the six sample lessons, published, from `supabase/seed/`.

## Roadmap

Done in this milestone: data model + RLS, pipeline, sample content, core app screens, CMS.
Next: Google sign-in and account sync → audio player with downloads → Google Play Billing with server-side verification → Hindi → Ramayana and Bible selections → Play Store release. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Screenshots (demo mode, web build)

| Today | Lesson | Discover | Quote card |
| --- | --- | --- | --- |
| ![Today](docs/screenshots/today.png) | ![Lesson](docs/screenshots/lesson-2-47.png) | ![Discover](docs/screenshots/discover.png) | ![Quote card](docs/screenshots/quote-card.png) |
