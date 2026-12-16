import { describe, expect, it } from "vitest";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { checkDraft, hasErrors, LessonDraftSchema } from "@wisdom/shared";
import { cleanSanskrit, toIast } from "../src/sources/gita";
import { loadCorpus, selectRefs, PIPELINE_ROOT } from "../src/corpus";
import { buildRows } from "../src/rows";
import { rowsToSql } from "../src/seedSql";
import type { DraftRecord } from "../src/draft";

describe("gita ingest helpers", () => {
  it("splits speaker lines and strips verse markers", () => {
    const r = cleanSanskrit("श्री भगवानुवाच\n\nअसंशयं महाबाहो मनो दुर्निग्रहं चलम्।\n\nअभ्यासेन तु कौन्तेय वैराग्येण च गृह्यते।।6.35।।\n ");
    expect(r.speaker).toBe("श्री भगवानुवाच");
    expect(r.text).not.toMatch(/6\.35/);
    expect(r.text.split("\n")).toHaveLength(2);
  });
  it("transliterates to IAST", () => {
    expect(toIast("कर्मण्येवाधिकारस्ते")).toBe("karmaṇyevādhikāraste");
  });
});

describe("corpus", async () => {
  const corpus = await loadCorpus("bhagavad-gita");
  it("has the full text with 18 chapters", () => {
    expect(corpus.sections).toHaveLength(18);
    expect(corpus.verses.length).toBeGreaterThanOrEqual(700);
    expect(new Set(corpus.verses.map((v) => v.ref)).size).toBe(corpus.verses.length);
  });
  it("selects refs by list, range and chapter", () => {
    expect(selectRefs(corpus, "2.47,2.48")).toEqual(["2.47", "2.48"]);
    expect(selectRefs(corpus, "2.47-2.50")).toEqual(["2.47", "2.48", "2.49", "2.50"]);
    expect(selectRefs(corpus, "12")).toHaveLength(20);
    expect(() => selectRefs(corpus, "2.999")).toThrow();
  });
});

describe("sample drafts", async () => {
  const corpus = await loadCorpus("bhagavad-gita");
  const dir = join(PIPELINE_ROOT, "samples", "bhagavad-gita", "en");
  const drafts: DraftRecord[] = await Promise.all(
    (await readdir(dir)).filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8"))),
  );
  it("all match the schema and pass editorial checks", () => {
    const known = new Set(corpus.verses.map((v) => v.ref));
    for (const d of drafts) {
      LessonDraftSchema.parse(d.draft);
      expect(hasErrors(checkDraft(d.draft, { knownRefs: known, selfRef: d.ref })), d.ref).toBe(false);
    }
  });
  it("seed SQL only ever inserts drafts", () => {
    const sql = rowsToSql(buildRows(corpus, drafts));
    expect(sql).not.toMatch(/'published'/);
    expect(sql).toMatch(/where lessons.status in \('draft', 'rejected'\)/);
  });
});

import { draftVerse } from "../src/draft";
import { wrap, quoteCardSvg } from "../src/social";
import type Anthropic from "@anthropic-ai/sdk";

describe("draftVerse", async () => {
  const corpus = await loadCorpus("bhagavad-gita");
  const sample = JSON.parse(await readFile(join(PIPELINE_ROOT, "samples/bhagavad-gita/en/2.47.json"), "utf8")) as DraftRecord;
  const fakeClient = (resp: object) => ({ beta: { messages: { parse: async (params: any) => ({ ...resp, _params: params }) } } }) as unknown as Anthropic;
  const verse = corpus.verses.find((v) => v.ref === "2.47")!;

  it("returns a checked draft record and sends the verse text", async () => {
    let sent: any;
    const client = { beta: { messages: { parse: async (p: any) => { sent = p; return { stop_reason: "end_turn", parsed_output: sample.draft, model: "claude-opus-5-5", usage: { input_tokens: 1, output_tokens: 2 } }; } } } } as unknown as Anthropic;
    const rec = await draftVerse(client, corpus, verse);
    expect(rec.ref).toBe("2.47");
    expect(rec.issues.filter((i) => i.severity === "error")).toEqual([]);
    expect(sent.model).toBe("claude-opus-5-5");
    expect(sent.messages[0].content).toContain(verse.original_text);
  });
  it("fails loudly on refusal or truncation", async () => {
    await expect(draftVerse(fakeClient({ stop_reason: "refusal" }), corpus, verse)).rejects.toThrow(/declined/);
    await expect(draftVerse(fakeClient({ stop_reason: "max_tokens" }), corpus, verse)).rejects.toThrow(/truncated/);
  });
});

describe("quote cards", () => {
  it("wraps text and escapes it", () => {
    expect(wrap("a bb ccc dddd", 6)).toEqual(["a bb", "ccc", "dddd"]);
    expect(quoteCardSvg({ quote: "<b> & me", reference: "Gita 2.47", title: "T" })).toContain("&lt;b&gt; &amp; me");
  });
});
