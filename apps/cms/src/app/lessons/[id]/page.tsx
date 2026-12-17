"use client";
/**
 * Lesson editor. Shows the verified source text next to the editable template
 * fields, the pipeline's checks, and the workflow actions for the current status.
 */
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TOPICS, TRANSITIONS, type ContentStatus } from "@wisdom/shared";
import { supabase } from "@/lib/supabase";

const FIELDS = [
  ["title", "Title", "A human situation, max 70 characters"],
  ["context", "Context", "What is happening in the passage"],
  ["simple_meaning", "Simple meaning", "No jargon"],
  ["deeper_meaning", "Traditional understanding", "Attributed in general terms; never invented quotes"],
  ["modern_application", "Modern application", "Clearly a present-day application"],
  ["reflection_question", "Reflection question", "One open question"],
  ["audio_script", "Audio script", "Narration, 2-4 minutes"],
] as const;
type Field = (typeof FIELDS)[number][0];

interface Lesson extends Record<Field, string | null> {
  id: string;
  slug: string;
  status: ContentStatus;
  is_premium: boolean;
  version: number;
  review_notes: string | null;
  generated_by: string | null;
  verse_id: string | null;
  verses: { ref: string; original_text: string; transliteration: string | null } | null;
  books: { title: string } | null;
  lesson_topics: { topics: { slug: string } }[];
}

export default function LessonEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [form, setForm] = useState<Record<Field, string>>({} as Record<Field, string>);
  const [translation, setTranslation] = useState<{ id: string; text: string } | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [premium, setPremium] = useState(false);
  const [note, setNote] = useState("");
  const [dailyDate, setDailyDate] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const db = supabase!;

  const load = useCallback(async () => {
    const { data, error } = await db
      .from("lessons")
      .select("*, verses(ref, original_text, transliteration), books(title), lesson_topics(topics(slug))")
      .eq("id", id)
      .single();
    if (error) return setMsg(error.message);
    const l = data as unknown as Lesson;
    setLesson(l);
    setForm(Object.fromEntries(FIELDS.map(([f]) => [f, l[f] ?? ""])) as Record<Field, string>);
    setTopics(l.lesson_topics.map((t) => t.topics.slug));
    setPremium(l.is_premium);
    if (l.verse_id) {
      const { data: t } = await db
        .from("translations")
        .select("id, text")
        .eq("verse_id", l.verse_id)
        .eq("is_primary", true)
        .maybeSingle();
      setTranslation(t);
    }
  }, [db, id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!lesson) return <main className="muted">{msg ?? "Loading…"}</main>;

  const save = async () => {
    setMsg(null);
    const { error } = await db.from("lessons").update({ ...form, is_premium: premium }).eq("id", id);
    if (error) return setMsg(error.message);
    if (translation) await db.from("translations").update({ text: translation.text }).eq("id", translation.id);
    const { data: all } = await db.from("topics").select("id, slug");
    await db.from("lesson_topics").delete().eq("lesson_id", id);
    const ids = (all ?? []).filter((t) => topics.includes(t.slug)).map((t) => ({ lesson_id: id, topic_id: t.id }));
    if (ids.length) await db.from("lesson_topics").insert(ids);
    setMsg("Saved.");
    load();
  };

  const transition = async (to: ContentStatus, needsNote?: boolean) => {
    if (needsNote && !note.trim()) return setMsg("Add a note explaining the decision first.");
    const { data: user } = await db.auth.getUser();
    const patch: Record<string, unknown> = { status: to };
    if (note.trim()) patch.review_notes = `${new Date().toISOString().slice(0, 10)} ${user.user?.email}: ${note.trim()}\n${lesson.review_notes ?? ""}`;
    if (to === "approved" || to === "published") {
      patch.reviewed_by = user.user?.id;
      patch.reviewed_at = new Date().toISOString();
    }
    const { error } = await db.from("lessons").update(patch).eq("id", id);
    if (error) return setMsg(error.message);
    setNote("");
    setMsg(`Moved to ${to}.`);
    load();
  };

  const scheduleDaily = async () => {
    if (!dailyDate) return;
    const { error } = await db.from("daily_verses").upsert({ day: dailyDate, lesson_id: id });
    setMsg(error ? error.message : `Scheduled as the daily lesson on ${dailyDate}.`);
  };

  const words = (form.audio_script ?? "").split(/\s+/).filter(Boolean).length;

  return (
    <main>
      <p><a href="#" onClick={(e) => { e.preventDefault(); router.back(); }}>← Queue</a></p>
      <div className="row">
        <h1 style={{ margin: 0 }}>{lesson.books?.title} {lesson.verses?.ref}</h1>
        <span className={`badge ${lesson.status}`}>{lesson.status.replace("_", " ")}</span>
        <span className="muted">v{lesson.version} · {lesson.generated_by}</span>
      </div>

      <div className="grid2" style={{ marginTop: 16 }}>
        <div>
          {lesson.verses && (
            <div className="card">
              <div className="original">{lesson.verses.original_text}</div>
              <div className="translit">{lesson.verses.transliteration}</div>
              <label>Translation <small>verify against the original; this is what readers see as the translation</small></label>
              <textarea value={translation?.text ?? ""} onChange={(e) => translation && setTranslation({ ...translation, text: e.target.value })} />
            </div>
          )}

          {FIELDS.map(([f, label, hint]) => (
            <div key={f}>
              <label>
                {label} <small>{hint}{f === "audio_script" ? ` · ${words} words` : ""}{f === "title" ? ` · ${form.title?.length ?? 0}/70` : ""}</small>
              </label>
              {f === "title" ? (
                <input type="text" value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
              ) : (
                <textarea
                  style={{ minHeight: f === "audio_script" ? 260 : 100 }}
                  value={form[f]}
                  onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                />
              )}
            </div>
          ))}

          <label>Life situations</label>
          <div className="row">
            {TOPICS.map((t) => (
              <label key={t.slug} style={{ fontWeight: 400, margin: 0 }}>
                <input
                  type="checkbox"
                  checked={topics.includes(t.slug)}
                  onChange={(e) => setTopics(e.target.checked ? [...topics, t.slug] : topics.filter((x) => x !== t.slug))}
                />{" "}
                {t.name}
              </label>
            ))}
          </div>
          <label style={{ fontWeight: 400 }}>
            <input type="checkbox" checked={premium} onChange={(e) => setPremium(e.target.checked)} /> Wisdom Plus (premium) lesson
          </label>
          <p>
            <button className="primary" onClick={save}>Save changes</button>{" "}
            {lesson.status === "published" && <span className="muted">Saving edits to a published lesson sends it back to review.</span>}
          </p>
        </div>

        <aside style={{ display: "grid", gap: 16, position: "sticky", top: 16 }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Workflow</h3>
            <label>Decision note <small>required to reject</small></label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 60 }} />
            <div className="row" style={{ marginTop: 8 }}>
              {TRANSITIONS[lesson.status].map((t) => (
                <button
                  key={t.to}
                  className={t.to === "published" || t.to === "approved" ? "primary" : t.to === "rejected" ? "danger" : ""}
                  onClick={() => transition(t.to, t.needsNote)}>
                  {t.label}
                </button>
              ))}
            </div>
            {msg && <p>{msg}</p>}
          </div>

          {lesson.review_notes && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Notes &amp; checks</h3>
              <div className="issues">{lesson.review_notes}</div>
            </div>
          )}

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Daily lesson</h3>
            <div className="row">
              <input type="date" value={dailyDate} onChange={(e) => setDailyDate(e.target.value)} style={{ width: "auto" }} />
              <button onClick={scheduleDaily} disabled={!dailyDate}>Schedule</button>
            </div>
            <p className="muted">Only shows to readers once the lesson is published.</p>
          </div>

          <div className="card preview">
            <span className="muted">Preview</span>
            <h3>{form.title}</h3>
            <p>{form.simple_meaning}</p>
            <p className="muted"><i>In everyday life:</i> {form.modern_application?.slice(0, 220)}…</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
