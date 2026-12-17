/** Normalised, verified source text for one book. Stored in pipeline/data/<book>/corpus.json. */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PIPELINE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DATA_DIR = join(PIPELINE_ROOT, "data");
export const OUTPUT_DIR = join(PIPELINE_ROOT, "output");

export interface CorpusVerse {
  ref: string; // "2.47"
  section: number;
  number: number;
  speaker: string | null;
  speaker_iast: string | null;
  original_text: string;
  transliteration: string;
  sort_order: number;
}

export interface CorpusSection {
  number: number;
  slug: string;
  name_original: string;
  title: string;
  verse_count: number;
}

export interface BookCorpus {
  book: string;
  original_language: string;
  source: {
    slug: string;
    title: string;
    url: string;
    license: "public_domain" | "licensed" | "original_work" | "unknown";
    license_notes: string;
    retrieved_at: string;
    checksums: Record<string, string>;
  };
  sections: CorpusSection[];
  verses: CorpusVerse[];
}

export const corpusPath = (book: string) => join(DATA_DIR, book, "corpus.json");

export async function saveCorpus(c: BookCorpus) {
  const p = corpusPath(c.book);
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, JSON.stringify(c, null, 2) + "\n");
  return p;
}

export async function loadCorpus(book: string): Promise<BookCorpus> {
  return JSON.parse(await readFile(corpusPath(book), "utf8")) as BookCorpus;
}

/** Parse "2.47,2.48" or "2.47-2.50" or "2" (whole chapter) into refs present in the corpus. */
export function selectRefs(corpus: BookCorpus, spec: string): string[] {
  const all = corpus.verses.map((v) => v.ref);
  const index = new Map(all.map((r, i) => [r, i]));
  const out: string[] = [];
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    if (/^\d+$/.test(part)) {
      out.push(...corpus.verses.filter((v) => v.section === Number(part)).map((v) => v.ref));
    } else if (part.includes("-")) {
      const [a, b] = part.split("-");
      const i = index.get(a!), j = index.get(b!);
      if (i === undefined || j === undefined || j < i) throw new Error(`Bad range ${part}`);
      out.push(...all.slice(i, j + 1));
    } else {
      if (!index.has(part)) throw new Error(`Unknown ref ${part}`);
      out.push(part);
    }
  }
  return [...new Set(out)];
}
