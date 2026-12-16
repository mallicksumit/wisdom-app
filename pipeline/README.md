# Content pipeline

```bash
cd pipeline
npm run pipeline -- <command>
```

| Command | What it does | Needs |
| --- | --- | --- |
| `ingest bhagavad-gita` | Fetch the Sanskrit text, generate IAST, write `data/bhagavad-gita/corpus.json` | network |
| `draft bhagavad-gita 2.47-2.50 [--lang en] [--concurrency 3]` | Claude drafts lessons into `output/drafts/` and runs the checks | Anthropic credentials |
| `check bhagavad-gita` | Re-run the editorial checks on saved drafts | – |
| `upload bhagavad-gita` | Send drafts without errors to Supabase as `draft` | Supabase service key |
| `audio --provider dry-run\|elevenlabs [--book b]` | Narrate **approved** lessons into storage | Supabase + TTS key |
| `social bhagavad-gita [--cards-only]` | Short-video script (Claude) + SVG quote card per lesson | Anthropic credentials (not for `--cards-only`) |
| `seed-sql bhagavad-gita [--drafts-dir d]` | Idempotent SQL seed for local dev | – |
| `export-demo bhagavad-gita --drafts-dir d [--premium refs] [--daily ref]` | Offline bundle for the app's demo mode | – |

Refs can be `2.47`, `2.47,2.48`, `2.47-2.50` or a whole chapter `2`.

## Credentials

Copy `.env.example` to `.env` (never commit it) or export the variables.

- **Claude:** run `ant auth login` once (browser sign-in to a Claude Console account; the SDK picks it up), or set `ANTHROPIC_API_KEY`. Uses `claude-opus-5-5` by default; override with `WISDOM_MODEL`.
- **Supabase:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Project settings → API). The service key bypasses RLS: keep it on your machine or in CI secrets only.
- **ElevenLabs (optional):** `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID`.

## Cost

Each lesson draft is one Claude request with adaptive thinking at `high` effort, roughly 3–4K input and 2–4K output tokens. Run a few verses first, review them in the CMS, then scale up. Start with `--concurrency 3`.

## Typical run

```bash
npm run pipeline -- draft bhagavad-gita 2.47-2.50
npm run pipeline -- check bhagavad-gita
npm run pipeline -- upload bhagavad-gita
# review in the CMS, approve
npm run pipeline -- audio --provider dry-run --book bhagavad-gita
npm run pipeline -- social bhagavad-gita
```
