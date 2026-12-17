/**
 * Turn a corpus + drafts into database rows. Used by both the SQL seed
 * generator (local dev) and the Supabase uploader.
 */
import type { BookCorpus } from "./corpus";
import type { DraftRecord } from "./draft";
import { BOOKS } from "./books";

export const WORKING_TRANSLATION_SOURCE = (language: string) => ({
  slug: `wisdom-working-translation-${language}`,
  title: "Wisdom app working translation",
  translator: "AI-assisted draft, reviewed by the editorial team",
  language,
  license: "original_work" as const,
  license_notes:
    "Original translation prepared for this app. Must be reviewed by a subject-matter editor before publication.",
});

export const lessonSlug = (book: string, ref: string, language: string) =>
  `${book}-${ref.replace(/[^0-9a-z]+/gi, "-")}-${language}`.toLowerCase();

export function buildRows(corpus: BookCorpus, drafts: DraftRecord[]) {
  const meta = BOOKS[corpus.book];
  if (!meta) throw new Error(`No book metadata for ${corpus.book}`);
  const verseBySection = new Map<number, number>();
  for (const v of corpus.verses) verseBySection.set(v.section, (verseBySection.get(v.section) ?? 0) + 1);

  return {
    tradition: { slug: meta.tradition.slug, name: meta.tradition.name },
    originalSource: {
      slug: corpus.source.slug,
      title: corpus.source.title,
      language: corpus.original_language,
      license: corpus.source.license,
      license_notes: corpus.source.license_notes,
      url: corpus.source.url,
    },
    book: {
      slug: meta.slug,
      title: meta.title,
      subtitle: meta.subtitle,
      introduction: meta.context,
      original_language: meta.original_language,
      section_label: meta.section_label,
      is_selection: meta.is_selection,
    },
    sections: corpus.sections.map((s) => ({
      slug: s.slug,
      number: s.number,
      title: s.title,
      sort_order: s.number,
    })),
    verses: corpus.verses.map((v) => ({
      section_slug: `chapter-${v.section}`,
      ref: v.ref,
      number: v.number,
      original_text: v.speaker ? `${v.speaker}\n${v.original_text}` : v.original_text,
      transliteration: v.speaker_iast ? `${v.speaker_iast}\n${v.transliteration}` : v.transliteration,
      sort_order: v.sort_order,
    })),
    lessons: drafts.map((d) => {
      const verse = corpus.verses.find((v) => v.ref === d.ref);
      return {
        slug: lessonSlug(d.book, d.ref, d.language),
        ref: d.ref,
        language: d.language,
        title: d.draft.title,
        context: d.draft.context,
        simple_meaning: d.draft.simple_meaning,
        deeper_meaning: d.draft.deeper_meaning,
        modern_application: d.draft.modern_application,
        reflection_question: d.draft.reflection_question,
        audio_script: d.draft.audio_script,
        estimated_minutes: Math.max(2, Math.round(d.draft.audio_script.split(/\s+/).length / 140)),
        generated_by: `pipeline:${d.model}:${d.prompt_version}`,
        review_notes: [
          d.draft.editor_notes,
          ...d.issues.map((i) => `[${i.severity}] ${i.field}: ${i.message}`),
        ]
          .filter(Boolean)
          .join("\n"),
        sort_order: verse?.sort_order ?? 0,
        working_translation: d.draft.working_translation,
        topics: d.draft.topics,
        related_refs: d.draft.related_refs,
      };
    }),
  };
}

export type Rows = ReturnType<typeof buildRows>;
