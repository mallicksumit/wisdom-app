/**
 * Step 3: send drafts to the CMS (Supabase) for editorial review.
 *
 * Uses the service-role key, so run it only from a trusted machine or CI.
 * Lessons are always written as 'draft' and an existing lesson that an editor
 * has already moved past draft is never overwritten.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { TOPICS } from "@wisdom/shared";
import type { Rows } from "./rows";
import { WORKING_TRANSLATION_SOURCE } from "./rows";

export function serviceClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example).");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>, what: string): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

export async function uploadRows(db: SupabaseClient, rows: Rows) {
  const tradition = await must(
    db.from("traditions").upsert(rows.tradition, { onConflict: "slug" }).select("id").single(),
    "tradition",
  );
  await must(
    db.from("topics").upsert(TOPICS.map((t, i) => ({ ...t, sort_order: i })), { onConflict: "slug" }),
    "topics",
  );
  const origSrc = await must(
    db.from("sources").upsert(rows.originalSource, { onConflict: "slug" }).select("id").single(),
    "source",
  );

  const existingBook = await must(db.from("books").select("id").eq("slug", rows.book.slug).maybeSingle(), "book lookup");
  const book =
    existingBook ??
    (await must(
      db.from("books").insert({ ...rows.book, tradition_id: (tradition as { id: string }).id, status: "draft" }).select("id").single(),
      "book insert",
    ));
  const bookId = (book as { id: string }).id;

  const sections = await must(
    db
      .from("sections")
      .upsert(rows.sections.map((s) => ({ ...s, book_id: bookId })), { onConflict: "book_id,slug" })
      .select("id, slug"),
    "sections",
  );
  const sectionId = new Map((sections as { id: string; slug: string }[]).map((s) => [s.slug, s.id]));

  for (let i = 0; i < rows.verses.length; i += 200) {
    await must(
      db.from("verses").upsert(
        rows.verses.slice(i, i + 200).map(({ section_slug, ...v }) => ({
          ...v,
          book_id: bookId,
          section_id: sectionId.get(section_slug),
          original_source_id: (origSrc as { id: string }).id,
        })),
        { onConflict: "book_id,ref" },
      ),
      "verses",
    );
  }

  const verses = await must(db.from("verses").select("id, ref").eq("book_id", bookId), "verse ids");
  const verseId = new Map((verses as { id: string; ref: string }[]).map((v) => [v.ref, v.id]));
  const topics = await must(db.from("topics").select("id, slug"), "topic ids");
  const topicId = new Map((topics as { id: string; slug: string }[]).map((t) => [t.slug, t.id]));

  const summary = { inserted: 0, updated: 0, skipped: [] as string[] };
  for (const l of rows.lessons) {
    const { ref, working_translation, topics: lessonTopics, related_refs, ...fields } = l;
    const existing = await must(
      db.from("lessons").select("id, status").eq("slug", l.slug).maybeSingle(),
      `lesson ${l.slug}`,
    );
    const ex = existing as { id: string; status: string } | null;
    if (ex && !["draft", "rejected"].includes(ex.status)) {
      summary.skipped.push(`${l.slug} (${ex.status})`);
      continue;
    }
    const row = { ...fields, book_id: bookId, verse_id: verseId.get(ref), status: "draft" };
    const saved = ex
      ? await must(db.from("lessons").update(row).eq("id", ex.id).select("id").single(), `update ${l.slug}`)
      : await must(db.from("lessons").insert(row).select("id").single(), `insert ${l.slug}`);
    ex ? summary.updated++ : summary.inserted++;
    const lessonId = (saved as { id: string }).id;

    const w = WORKING_TRANSLATION_SOURCE(l.language);
    const src = await must(db.from("sources").upsert(w, { onConflict: "slug" }).select("id").single(), "translation source");
    await must(
      db.from("translations").upsert(
        { verse_id: verseId.get(ref), language: l.language, text: working_translation, source_id: (src as { id: string }).id, is_primary: true },
        { onConflict: "verse_id,source_id" },
      ),
      "translation",
    );
    await must(db.from("lesson_topics").delete().eq("lesson_id", lessonId), "clear topics");
    await must(
      db.from("lesson_topics").insert(lessonTopics.map((t) => ({ lesson_id: lessonId, topic_id: topicId.get(t) }))),
      "topics",
    );
    await must(db.from("lesson_related_verses").delete().eq("lesson_id", lessonId), "clear related");
    const related = related_refs.map((r) => verseId.get(r)).filter(Boolean);
    if (related.length)
      await must(
        db.from("lesson_related_verses").insert(related.map((v) => ({ lesson_id: lessonId, verse_id: v }))),
        "related",
      );
  }
  return summary;
}
