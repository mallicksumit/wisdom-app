# Wisdom mobile app

Expo SDK 58 + Expo Router + TypeScript. Android first.

```bash
npx expo start            # a = Android emulator, w = web
npm run typecheck
```

- No `.env`: demo mode with the bundled sample lessons (`src/data/demo-content.json`, regenerate with `npm run pipeline -- export-demo bhagavad-gita --drafts-dir samples/bhagavad-gita/en --premium 6.5,6.35 --daily 2.47`).
- With `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`: live content from Supabase.

Routes live in `src/app/`. See `AGENTS.md` for Expo-specific rules and `../../docs/ARCHITECTURE.md` for the overall design.
