/** Shapes returned by the database read API (see supabase/migrations). */

export type ContentStatus = "draft" | "in_review" | "approved" | "published" | "rejected" | "archived";

export interface LessonCard {
  id: string;
  slug: string;
  title: string;
  language: string;
  book_id: string;
  book_slug: string;
  book_title: string;
  ref: string | null;
  section_title: string | null;
  estimated_minutes: number;
  is_premium: boolean;
  sort_order: number;
  teaser: string;
  topic_slugs: string[];
}

export interface SourceRef {
  title: string;
  translator?: string | null;
  edition?: string | null;
  year?: number | null;
  license: "public_domain" | "licensed" | "original_work" | "unknown";
}

/** Result of get_lesson(slug). Premium fields are null when `locked`. */
export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  language: string;
  is_premium: boolean;
  locked: boolean;
  estimated_minutes: number;
  version: number;
  book: { slug: string; title: string; section_label: string; is_selection: boolean };
  verse: {
    ref: string;
    section: string;
    original_text: string;
    transliteration: string | null;
    original_source: SourceRef | null;
    translation: { text: string; language: string; source: SourceRef } | null;
  } | null;
  context: string | null;
  simple_meaning: string | null;
  deeper_meaning: string | null;
  modern_application: string | null;
  reflection_question: string | null;
  audio: { kind: "narration" | "recitation"; storage_path: string; duration_seconds: number | null }[] | null;
  topics: { slug: string; name: string }[];
  prev_slug: string | null;
  next_slug: string | null;
}
