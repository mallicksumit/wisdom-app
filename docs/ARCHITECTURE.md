# Architecture

## Overview

```
        ┌───────────────┐   drafts (status=draft)   ┌───────────────────────┐
source → │   pipeline    │ ────────────────────────▶ │  Supabase / Postgres  │ ◀── CMS (editors, RLS is_editor)
 text    │ Claude + checks│ ◀── approved lessons ─── │  RLS + get_lesson()   │
        └──────┬────────┘   (audio, social)         └──────────┬────────────┘
               │ export-demo                                   │ anon key + user session
               ▼                                               ▼
        demo-content.json ───────────────────────────▶ Mobile app (Expo)
```

## Content model (`supabase/migrations`)

- `traditions → books → sections (nestable) → verses`. Any scripture structure fits: chapters, kandas, parvas, testaments/books/chapters.
- `translations` (per verse, per language, each pointing at a `source`).
- `lessons`: one passage + the editorial template fields, in one language. `status`, `version`, `generated_by`, `reviewed_by`, `review_notes`.
- `interpretations` (Different Perspectives, later), `lesson_related_verses`, `topics` + `lesson_topics` (life situations), `audio_assets`, `daily_verses`, `learning_paths`.
- `sources` is the licence register: every text, translation and recording references one.
- User data: `profiles`, `user_progress`, `bookmarks`, `journal_entries`, `lesson_feedback`, `subscriptions`.

## Security

- Row level security on every table. Reference data is public; editorial tables are editor-only; user tables are owner-only.
- Readers never select `lessons` directly. They use the `lesson_cards` view (teasers) and `get_lesson(slug)`, which withholds premium fields unless `has_entitlement()`.
- `subscriptions` is written only by the service role after server-side Google Play verification (subscriptions milestone).
- Workflow is enforced in the DB: editors can only make allowed status moves, publishing requires a reviewer, and editing a published lesson sends it back to review with a version bump. Every status change is logged in `lesson_reviews`.
- `delete_my_account()` removes the auth user and cascades to all personal data (Play policy).

These are covered by `supabase/test/rls_test.sql` (`npm run db:test`).

## Mobile app (`apps/mobile`)

- Expo SDK 58, Expo Router, native tabs: **Today**, **Explore**, **Discover**, **Journey**; stack screens for lesson, book, topic and the Wisdom Plus paywall.
- `src/services/content.ts` is the only data access layer: `liveRepo` (Supabase) or `demoRepo` (bundled export). Swapping needs only env vars.
- Reader state (bookmarks, progress, streak, private journal) is on-device for now and moves to the user tables with sign-in.
- Listening: plays narration files when present; until then previews the narration script with on-device TTS (`expo-speech`), with 0.75x–1.5x speed.

## CMS (`apps/cms`)

Next.js app using the anon key + the editor's own session (no service key). Review queue by status, lesson editor beside the original text, workflow buttons, premium toggle, topic tagging, daily-lesson scheduling, licence register.

## Design system

Warm paper background, ink text, one saffron accent (`src/constants/theme.ts`). Serif for reading text, sans for UI. Original-language text centred and large. Dark mode supported. Screens use the primitives in `src/components/ui.tsx` and always handle loading, empty and error states.

## Next milestones

1. **Auth:** Google Sign-In via Supabase Auth (Credential Manager on Android), onboarding, sync on-device state to user tables.
2. **Audio:** `expo-audio` player with background playback, lock-screen controls, downloads; signed URLs for premium audio.
3. **Subscriptions:** Google Play Billing (direct or RevenueCat), Edge Function for purchase verification + RTDN webhook → `subscriptions`.
4. **Languages:** Hindi lessons (`language='hi'`), UI localisation.
5. **Library:** Ramayana and Bible selections (`is_selection = true`), then Mahabharata.
6. **Release:** EAS build (AAB, target API 36), Data Safety, privacy policy, closed testing.
