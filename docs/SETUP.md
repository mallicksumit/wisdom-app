# Connecting Anthropic and Supabase

Keys live in **GitHub repository secrets** (Settings → Secrets and variables → Actions). Never paste them into chat, issues or committed files.

## 1. Anthropic API key

Create a key at console.anthropic.com → API keys. Add a spending limit under Billing → Limits.

| Secret | Value |
| --- | --- |
| `ANTHROPIC_API_KEY` | the key |

## 2. Supabase project

Create a project at supabase.com (region: Mumbai `ap-south-1` for India). Save the database password.

| Secret | Where to find it |
| --- | --- |
| `SUPABASE_PROJECT_REF` | the id in the project URL, `supabase.com/dashboard/project/<ref>` |
| `SUPABASE_DB_PASSWORD` | the password you set when creating the project |
| `SUPABASE_ACCESS_TOKEN` | supabase.com/dashboard/account/tokens → Generate new token |
| `SUPABASE_URL` | Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → `service_role` secret key |

## 3. Run it

1. Actions → **Deploy database** → Run workflow. Applies the migrations.
2. Actions → **Content pipeline** → Run workflow with `upload_samples` ticked (and optionally `refs`, e.g. `2.47-2.50`, to draft new lessons with Claude). Loads the Gita text and drafts into the CMS.
3. Supabase → Authentication → Users → Add user (your email + password, auto-confirm).
4. Supabase → SQL editor: `update profiles set is_editor = true where id = (select id from auth.users where email = 'you@example.com');`

## 4. Point the apps at it (on your computer)

The URL and the **anon/publishable** key are public by design (RLS protects data).

`apps/cms/.env.local`
```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

`apps/mobile/.env`
```
EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

Then `npm run dev -w apps/cms`, sign in, review the drafts, approve and publish them, and publish the book under **Books**. The app shows them once published.

For running the pipeline locally instead, put the same values in `pipeline/.env` (git-ignored) or run `ant auth login` for Claude.
