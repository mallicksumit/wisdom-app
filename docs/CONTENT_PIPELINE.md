# Content pipeline and editorial standards

```
1. ingest   verified source text      → pipeline/data/<book>/corpus.json   (committed)
2. draft    Claude, fixed template     → pipeline/output/drafts/…          (AI draft)
3. check    automatic editorial checks → errors block upload, warnings go to the editor
4. upload   to Supabase as 'draft'     → CMS review queue
5. review   human editor in the CMS    → in_review → approved → published
6. audio    TTS for APPROVED lessons   → storage + audio_assets (draft until an editor listens)
7. social   video script + quote card  → pipeline/output/social/… for a human to post
```

Commands and setup: [pipeline/README.md](../pipeline/README.md). Automation: the **Content pipeline** GitHub Action (manual trigger) runs steps 2–4.

## Sources and licensing

| Book | Original text | Translation |
| --- | --- | --- |
| Bhagavad Gita | Sanskrit (Devanagari) from github.com/gita/gita, Unlicense; ancient text is public domain. 701 verses (this edition counts 13.1 separately). | **Working translation** drafted per verse in the pipeline and reviewed by an editor (`original_work`). |

We deliberately do **not** import that dataset's modern translations, commentaries, word meanings or chapter summaries: they come from 20th-century editions that may be under copyright. IAST transliteration is generated from the Devanagari by `@indic-transliteration/sanscript`.

Before adding a book, add a row to `sources` with its licence, and record who verified it.

## The lesson template

Defined once in `packages/shared/src/lesson.ts` and used by the pipeline prompt, the checks and the CMS:

title (a human situation) · working translation · context · simple meaning · traditional understanding · modern application · reflection question · audio script · topics (from the fixed list) · related verses (same book, must exist) · editor notes.

## Editorial principles

1. Work only from the given verse. Never invent verses, quotations or commentators' words.
2. Keep layers separate. A modern application is labelled as such and is never presented as the original meaning.
3. Respect the text and its tradition. No reducing it to a motivational quote, no claiming all traditions say the same thing.
4. Plain, warm language; gender-neutral examples where natural.
5. No medical, legal or financial advice. For grief, anxiety and anger, keep examples everyday and non-clinical.
6. The AI output is a draft. Editors verify translation choices and anything flagged in editor notes.

## Automatic checks (`checkDraft`)

Errors (block upload): title over 70 characters, reflection not a question, 0 or more than 3 topics, related verse that doesn't exist or is the lesson's own verse, empty fields.
Warnings (shown to the editor): audio script outside 200–750 words, overclaiming phrases ("the only meaning", "science proves", "guaranteed"), apparent quotations of other texts.

## Audio

Generated once per lesson version for approved lessons only, stored in the private `audio` bucket, and published by an editor after listening. Original-language recitation is recorded or reviewed separately; TTS is used for explanations only. Test pronunciation per language before choosing a provider.

## Sample content

`pipeline/samples/bhagavad-gita/en` holds six lessons (2.14, 2.47, 2.63, 3.21, 6.5, 6.35) drafted by Claude in a Claude Code session using this template. They are AI drafts awaiting subject-matter review, used for local development and the app's demo mode.
