/**
 * Ingest the Bhagavad Gita's original Sanskrit text.
 *
 * Source: github.com/gita/gita (released under the Unlicense). We take ONLY the
 * Devanagari verse text and chapter names, which are ancient public-domain
 * text. We deliberately do NOT import that repo's translations, commentaries,
 * word meanings, transliterations or chapter summaries, because those come
 * from modern editions that may be under copyright. Transliteration (IAST) is
 * generated here from the Devanagari with @indic-transliteration/sanscript.
 */
import { createHash } from "node:crypto";
import Sanscript from "@indic-transliteration/sanscript";
import type { BookCorpus, CorpusVerse } from "../corpus";

const BASE = "https://raw.githubusercontent.com/gita/gita/main/data";

interface RawVerse {
  chapter_number: number;
  verse_number: number;
  text: string;
}
interface RawChapter {
  chapter_number: number;
  name: string;
  verses_count: number;
}

async function fetchJson<T>(url: string): Promise<{ data: T; sha256: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  const text = await res.text();
  return { data: JSON.parse(text) as T, sha256: createHash("sha256").update(text).digest("hex") };
}

/** Split off a leading speaker line ("श्रीभगवानुवाच") and strip verse markers like ।।2.47।। */
export function cleanSanskrit(raw: string): { speaker: string | null; text: string } {
  const lines = raw
    .replace(/[।|]{2}\s*\d+\.\d+\s*[।|]{2}/g, "॥")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  let speaker: string | null = null;
  if (lines.length > 1 && /वाच$/.test(lines[0]!)) speaker = lines.shift()!;
  return { speaker, text: lines.join("\n") };
}

export function toIast(devanagari: string): string {
  return Sanscript.t(devanagari, "devanagari", "iast");
}

export async function ingestGita(): Promise<BookCorpus> {
  const [verses, chapters] = await Promise.all([
    fetchJson<RawVerse[]>(`${BASE}/verse.json`),
    fetchJson<RawChapter[]>(`${BASE}/chapters.json`),
  ]);

  const out: CorpusVerse[] = verses.data
    .slice()
    .sort((a, b) => a.chapter_number - b.chapter_number || a.verse_number - b.verse_number)
    .map((v, i) => {
      const { speaker, text } = cleanSanskrit(v.text);
      return {
        ref: `${v.chapter_number}.${v.verse_number}`,
        section: v.chapter_number,
        number: v.verse_number,
        speaker,
        speaker_iast: speaker ? toIast(speaker) : null,
        original_text: text,
        transliteration: toIast(text),
        sort_order: i + 1,
      };
    });

  return {
    book: "bhagavad-gita",
    original_language: "sa",
    source: {
      slug: "gita-sanskrit-gita-gita-repo",
      title: "Bhagavad Gita, Sanskrit text (Devanagari)",
      url: "https://github.com/gita/gita",
      license: "public_domain",
      license_notes:
        "Ancient Sanskrit text is public domain; the digital dataset is released under the Unlicense. Only original verse text and chapter names are used.",
      retrieved_at: new Date().toISOString(),
      checksums: { "verse.json": verses.sha256, "chapters.json": chapters.sha256 },
    },
    sections: chapters.data
      .sort((a, b) => a.chapter_number - b.chapter_number)
      .map((c) => ({
        number: c.chapter_number,
        slug: `chapter-${c.chapter_number}`,
        name_original: c.name,
        title: `Chapter ${c.chapter_number} · ${titleCase(toIast(c.name))}`,
        verse_count: c.verses_count,
      })),
    verses: out,
  };
}

function titleCase(s: string) {
  return s.replace(/(^|[\s-])(\p{L})/gu, (_m, p: string, c: string) => p + c.toUpperCase());
}
