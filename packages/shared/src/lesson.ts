import { z } from "zod";
import { TOPIC_SLUGS } from "./topics";

/**
 * The editorial template every lesson follows. The content pipeline asks the
 * model for exactly this shape, and the CMS edits exactly these fields.
 *
 * Editorial principle: keep the original text, translation, traditional
 * understanding and modern application clearly separate.
 */
export const LessonDraftSchema = z.object({
  title: z
    .string()
    .describe("A short human-situation title, e.g. 'When you are afraid of making the wrong decision'. Max 70 chars."),
  working_translation: z
    .string()
    .describe("A faithful, plain-English translation of the verse itself. No interpretation."),
  context: z
    .string()
    .describe("What is happening in the text at this point: who is speaking, to whom, and why. 2-4 sentences."),
  simple_meaning: z
    .string()
    .describe("The meaning in simple language with no jargon. 2-3 sentences."),
  deeper_meaning: z
    .string()
    .describe(
      "Traditional / philosophical understanding. Attribute views to schools or commentators only in general terms (e.g. 'Many traditional commentators read this as...'). Never invent quotes. 3-5 sentences.",
    ),
  modern_application: z
    .string()
    .describe(
      "A concrete everyday example (work, family, health, study) showing how someone today might apply this. Clearly a modern application, not a claim about the original meaning. 1-2 short paragraphs.",
    ),
  reflection_question: z.string().describe("One open, non-judgemental question for the reader."),
  audio_script: z
    .string()
    .describe(
      "A natural narration script (about 300-550 words, 2-4 minutes) covering the translation, context, meaning, application and reflection. Do not include the original-language verse; recitation is recorded separately.",
    ),
  topics: z
    .array(z.enum(TOPIC_SLUGS))
    .describe("1-3 life-situation topics from the allowed list that this verse genuinely speaks to."),
  related_refs: z
    .array(z.string())
    .describe("0-3 references to other verses in the SAME book that are closely related, in the same 'chapter.verse' format. Only include ones you are confident about."),
  editor_notes: z
    .string()
    .describe("Anything an editor should double-check: uncertain translation choices, sensitive points, or disputed interpretations. Empty string if none."),
});

export type LessonDraft = z.infer<typeof LessonDraftSchema>;

/** Rules a draft must pass before it is saved for editorial review. */
export interface DraftIssue {
  field: keyof LessonDraft | "verse";
  severity: "error" | "warning";
  message: string;
}

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const OVERCLAIMS = [
  /\bthe (only|true|correct) meaning\b/i,
  /\bscience (has )?prove[sd]?\b/i,
  /\bguarantee[sd]?\b/i,
  /\ball (religions|scriptures) (say|teach) the same\b/i,
];

export function checkDraft(
  draft: LessonDraft,
  opts: { knownRefs: Set<string>; selfRef: string },
): DraftIssue[] {
  const issues: DraftIssue[] = [];
  const err = (field: DraftIssue["field"], message: string) => issues.push({ field, severity: "error", message });
  const warn = (field: DraftIssue["field"], message: string) => issues.push({ field, severity: "warning", message });

  if (draft.title.length > 70) err("title", `Title is ${draft.title.length} chars (max 70).`);
  if (!draft.reflection_question.trim().endsWith("?")) err("reflection_question", "Reflection must be a question.");
  if (draft.topics.length < 1 || draft.topics.length > 3) err("topics", "Use 1-3 topics.");

  const audioWords = wordCount(draft.audio_script);
  if (audioWords < 200 || audioWords > 750) warn("audio_script", `Audio script is ${audioWords} words (aim for 300-550).`);

  for (const ref of draft.related_refs) {
    if (ref === opts.selfRef) err("related_refs", `Related ref ${ref} is the lesson's own verse.`);
    else if (!opts.knownRefs.has(ref)) err("related_refs", `Related ref ${ref} does not exist in the source text.`);
  }

  const fields: (keyof LessonDraft)[] = ["context", "simple_meaning", "deeper_meaning", "modern_application", "audio_script"];
  for (const f of fields) {
    const text = String(draft[f]);
    if (!text.trim()) err(f, "Empty field.");
    for (const re of OVERCLAIMS) if (re.test(text)) warn(f, `Possible overclaim: "${text.match(re)?.[0]}".`);
    // Model must not quote scripture it was not given.
    if (/["“][^"”]{40,}["”]\s*\(?\s*(Bible|Quran|Gita|Bhagavad)/i.test(text))
      warn(f, "Looks like a quotation from another text; verify or remove.");
  }
  return issues;
}

export const hasErrors = (issues: DraftIssue[]) => issues.some((i) => i.severity === "error");
