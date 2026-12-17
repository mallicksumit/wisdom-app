#!/usr/bin/env -S npx tsx
/**
 * Wisdom content pipeline.
 *
 *   ingest  <book>                       Fetch + normalise verified source text into data/<book>/corpus.json
 *   draft   <book> <refs> [--lang en]    Claude drafts lessons into output/drafts (needs ANTHROPIC_API_KEY or `ant auth login`)
 *   check   <book> [--lang en]           Re-run editorial checks on saved drafts
 *   seed-sql <book> [--lang en] [--out f] [--publish-book]  Write an idempotent SQL seed for local dev
 *   upload  <book> [--lang en] [--drafts-dir d]  Send drafts to Supabase as status 'draft' for review in the CMS
 *   audio   [--book b] [--provider dry-run|elevenlabs] [--limit n]   Narrate APPROVED lessons
 *   social  <book> [--drafts-dir d] [--cards-only]  Short-video scripts (Claude) + quote cards (SVG) for review
 *   export-demo <book> --drafts-dir d [--premium 6.5,6.35] [--daily 2.47]   Offline content bundle for the mobile demo mode
 *
 * refs: "2.47", "2.47,2.48", "2.47-2.50" or "2" (whole chapter).
 */
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { checkDraft, hasErrors } from "@wisdom/shared";
import { loadCorpus, saveCorpus, selectRefs, OUTPUT_DIR, PIPELINE_ROOT } from "./corpus";
import { ingestGita } from "./sources/gita";
import { draftVerse, saveDraft, mapLimit, MODEL, type DraftRecord } from "./draft";
import { buildRows } from "./rows";
import { rowsToSql } from "./seedSql";
import { serviceClient, uploadRows } from "./upload";
import { generateAudio, dryRunProvider, elevenLabsProvider } from "./audio";
import { buildDemoBundle } from "./demo";
import { draftSocial, writeSocial } from "./social";

const INGESTERS: Record<string, () => ReturnType<typeof ingestGita>> = {
  "bhagavad-gita": ingestGita,
};

function flag(args: string[], name: string, fallback?: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return args[i + 1];
}
const has = (args: string[], name: string) => args.includes(`--${name}`);

async function loadDrafts(book: string, lang: string): Promise<DraftRecord[]> {
  const dir = join(OUTPUT_DIR, "drafts", book, lang);
  const files = await readdir(dir).catch(() => [] as string[]);
  const recs = await Promise.all(
    files.filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8")) as DraftRecord),
  );
  return recs.sort((a, b) => a.ref.localeCompare(b.ref, undefined, { numeric: true }));
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  const lang = flag(args, "lang", "en")!;

  switch (cmd) {
    case "ingest": {
      const book = args[0] ?? "";
      const ingest = INGESTERS[book];
      if (!ingest) throw new Error(`Unknown book "${book}". Known: ${Object.keys(INGESTERS).join(", ")}`);
      const corpus = await ingest();
      const p = await saveCorpus(corpus);
      console.log(`Saved ${corpus.verses.length} verses in ${corpus.sections.length} sections -> ${p}`);
      return;
    }

    case "draft": {
      const [book, spec] = args;
      if (!book || !spec) throw new Error("usage: draft <book> <refs>");
      const corpus = await loadCorpus(book);
      const refs = selectRefs(corpus, spec);
      const concurrency = Number(flag(args, "concurrency", "3"));
      console.log(`Drafting ${refs.length} lesson(s) for ${book} with ${MODEL} (concurrency ${concurrency})...`);
      const client = new Anthropic();
      const results = await mapLimit(refs, concurrency, async (ref) => {
        const verse = corpus.verses.find((v) => v.ref === ref)!;
        const rec = await draftVerse(client, corpus, verse, lang);
        await saveDraft(rec);
        const errs = rec.issues.filter((i) => i.severity === "error").length;
        console.log(`  ${ref}: "${rec.draft.title}" (${errs} errors, ${rec.issues.length - errs} warnings)`);
        return rec;
      });
      const failed = results.flatMap((r, i) => (r.status === "rejected" ? [`${refs[i]}: ${String(r.reason)}`] : []));
      if (failed.length) {
        console.error(`Failed:\n  ${failed.join("\n  ")}`);
        process.exitCode = 1;
      }
      return;
    }

    case "check": {
      const book = args[0]!;
      const corpus = await loadCorpus(book);
      const knownRefs = new Set(corpus.verses.map((v) => v.ref));
      let bad = 0;
      for (const d of await loadDrafts(book, lang)) {
        const issues = checkDraft(d.draft, { knownRefs, selfRef: d.ref });
        if (hasErrors(issues)) bad++;
        console.log(`${d.ref}: ${issues.length ? issues.map((i) => `[${i.severity}] ${i.field}: ${i.message}`).join("; ") : "ok"}`);
      }
      if (bad) process.exitCode = 1;
      return;
    }

    case "seed-sql": {
      const book = args[0]!;
      const corpus = await loadCorpus(book);
      const drafts = await loadDrafts(book, lang);
      const extra = flag(args, "drafts-dir");
      if (extra) {
        for (const f of (await readdir(extra)).filter((f) => f.endsWith(".json")))
          drafts.push(JSON.parse(await readFile(join(extra, f), "utf8")) as DraftRecord);
      }
      const out = flag(args, "out", join(PIPELINE_ROOT, "..", "supabase", "seed", `${book}.sql`))!;
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, rowsToSql(buildRows(corpus, drafts), { publishedBook: has(args, "publish-book") }));
      console.log(`Wrote ${out} (${corpus.verses.length} verses, ${drafts.length} draft lessons)`);
      return;
    }

    case "upload": {
      const book = args[0]!;
      const corpus = await loadCorpus(book);
      const dir = flag(args, "drafts-dir");
      const all = dir
        ? await Promise.all(
            (await readdir(dir)).filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8")) as DraftRecord),
          )
        : await loadDrafts(book, lang);
      const drafts = all.filter((d) => !hasErrors(d.issues));
      const summary = await uploadRows(serviceClient(), buildRows(corpus, drafts));
      console.log(`Uploaded: ${summary.inserted} new, ${summary.updated} updated drafts.`);
      if (summary.skipped.length) console.log(`Skipped (already under review / published): ${summary.skipped.join(", ")}`);
      return;
    }

    case "audio": {
      const provider = flag(args, "provider", "dry-run") === "elevenlabs" ? elevenLabsProvider() : dryRunProvider;
      const report = await generateAudio(serviceClient(), provider, {
        book: flag(args, "book"),
        limit: Number(flag(args, "limit", "50")),
      });
      console.log(report.join("\n") || "No approved lessons need audio.");
      return;
    }

    case "social": {
      const book = args[0]!;
      const dir = flag(args, "drafts-dir");
      const recs = dir
        ? await Promise.all(
            (await readdir(dir)).filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8")) as DraftRecord),
          )
        : await loadDrafts(book, lang);
      const cardsOnly = has(args, "cards-only");
      const client = cardsOnly ? null : new Anthropic();
      const results = await mapLimit(recs, 3, async (rec) => {
        const post = client ? await draftSocial(client, rec) : null;
        const out = await writeSocial(rec, post);
        console.log(`  ${rec.ref}: ${out}`);
      });
      if (results.some((r) => r.status === "rejected")) {
        console.error(results.filter((r) => r.status === "rejected").map((r) => String((r as PromiseRejectedResult).reason)).join("\n"));
        process.exitCode = 1;
      }
      return;
    }

    case "export-demo": {
      const book = args[0]!;
      const corpus = await loadCorpus(book);
      const dir = flag(args, "drafts-dir");
      const drafts = dir
        ? await Promise.all(
            (await readdir(dir)).filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8")) as DraftRecord),
          )
        : await loadDrafts(book, lang);
      const premium = (flag(args, "premium", "") ?? "").split(",").filter(Boolean);
      const out = flag(args, "out", join(PIPELINE_ROOT, "..", "apps", "mobile", "src", "data", "demo-content.json"))!;
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, JSON.stringify(buildDemoBundle(corpus, drafts, premium, flag(args, "daily")), null, 2) + "\n");
      console.log(`Wrote ${out} (${drafts.length} lessons)`);
      return;
    }

    default:
      console.log(`Commands: ingest, draft, check, seed-sql, upload, audio, social, export-demo. See pipeline/README.md.`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
