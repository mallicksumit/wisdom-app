/**
 * Step 2 of the content pipeline: AI-assisted drafting.
 *
 * For each verse, Claude drafts the lesson fields in the fixed editorial
 * template (LessonDraftSchema). Drafts are written to pipeline/output/drafts
 * and are NEVER published from here: they go to the CMS as status 'draft' and
 * need human approval.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LessonDraftSchema, TOPICS, checkDraft, type LessonDraft, type DraftIssue } from "@wisdom/shared";
import { OUTPUT_DIR, type BookCorpus, type CorpusVerse } from "./corpus";
import { BOOKS } from "./books";

export const MODEL = process.env.WISDOM_MODEL ?? "claude-opus-5-5";

export interface DraftRecord {
  book: string;
  ref: string;
  language: string;
  model: string;
  created_at: string;
  prompt_version: string;
  draft: LessonDraft;
  issues: DraftIssue[];
  usage?: { input_tokens: number; output_tokens: number };
}

export const PROMPT_VERSION = "lesson-v1";

const SYSTEM = `You are a careful editor for a learning app that helps people understand ancient scripture and apply it to modern life, without requiring them to be religious or scholarly.

Editorial principles (follow all of them):
1. Authenticity first. Work only from the verse text you are given. Never invent verses, quotations, commentators' words, or historical facts. If you are unsure, say so in editor_notes.
2. Keep layers separate: the translation says what the text says; context says what is happening; deeper_meaning gives traditional understanding (attributed in general terms); modern_application is clearly a present-day application, not a claim about original intent.
3. Respect. The text is sacred to many people. Do not reduce it to a motivational quote, do not mock or flatten other traditions, and do not claim all traditions say the same thing.
4. Plain, warm language for a general adult audience. No jargon without a short explanation. Use gender-neutral examples where natural.
5. No medical, legal or financial advice. For grief, anxiety or anger, keep examples everyday and non-clinical.
6. Your output is a draft for a human subject-matter editor. Flag anything they should verify in editor_notes.`;

function versePrompt(corpus: BookCorpus, verse: CorpusVerse, language: string): string {
  const book = BOOKS[corpus.book];
  if (!book) throw new Error(`No book metadata for ${corpus.book}`);
  const section = corpus.sections.find((s) => s.number === verse.section);
  const i = corpus.verses.findIndex((v) => v.ref === verse.ref);
  const neighbours = corpus.verses.slice(Math.max(0, i - 2), i + 3).filter((v) => v.ref !== verse.ref);

  const fmt = (v: CorpusVerse) =>
    `${book.title} ${v.ref}${v.speaker_iast ? ` (speaker: ${v.speaker_iast})` : ""}\n${v.original_text}\n${v.transliteration}`;

  return `Draft one lesson in ${language === "en" ? "English" : language}.

<book>${book.title}. ${book.context}</book>
<section>${section?.title ?? `Section ${verse.section}`}</section>

<verse>
${fmt(verse)}
</verse>

<surrounding_verses note="for context only; do not write lessons for these">
${neighbours.map(fmt).join("\n\n")}
</surrounding_verses>

<allowed_topics>
${TOPICS.map((t) => `${t.slug}: ${t.situation}`).join("\n")}
</allowed_topics>

Write each field as its description says. related_refs must be other verses of the same book in "chapter.verse" form; leave it empty if unsure.`;
}

export async function draftVerse(
  client: Anthropic,
  corpus: BookCorpus,
  verse: CorpusVerse,
  language = "en",
): Promise<DraftRecord> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: betaZodOutputFormat(LessonDraftSchema) },
    // If a safety classifier declines (unlikely for this content), let the API
    // re-run on a fallback model instead of failing the batch.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: versePrompt(corpus, verse, language) }],
  });

  if (response.stop_reason === "refusal") throw new Error(`Model declined ${verse.ref}`);
  if (response.stop_reason === "max_tokens") throw new Error(`Output truncated for ${verse.ref}`);
  const draft = response.parsed_output;
  if (!draft) throw new Error(`No parseable draft for ${verse.ref}`);

  const knownRefs = new Set(corpus.verses.map((v) => v.ref));
  return {
    book: corpus.book,
    ref: verse.ref,
    language,
    model: response.model,
    created_at: new Date().toISOString(),
    prompt_version: PROMPT_VERSION,
    draft,
    issues: checkDraft(draft, { knownRefs, selfRef: verse.ref }),
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  };
}

export const draftPath = (book: string, language: string, ref: string) =>
  join(OUTPUT_DIR, "drafts", book, language, `${ref}.json`);

export async function saveDraft(rec: DraftRecord) {
  const p = draftPath(rec.book, rec.language, rec.ref);
  await mkdir(join(p, ".."), { recursive: true });
  await writeFile(p, JSON.stringify(rec, null, 2) + "\n");
  return p;
}

/** Run with bounded concurrency so a batch of verses doesn't hit rate limits. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await fn(items[i]!) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
