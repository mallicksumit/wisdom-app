"use client";
/** Review queue: every lesson by workflow status. AI drafts land in "draft". */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ContentStatus } from "@wisdom/shared";
import { supabase } from "@/lib/supabase";

const STATUSES: ContentStatus[] = ["draft", "in_review", "approved", "published", "rejected", "archived"];

interface Row {
  id: string;
  slug: string;
  title: string;
  status: ContentStatus;
  is_premium: boolean;
  generated_by: string | null;
  review_notes: string | null;
  updated_at: string;
  version: number;
  verses: { ref: string } | null;
  books: { title: string } | null;
}

export default function Queue() {
  const [status, setStatus] = useState<ContentStatus>("draft");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase!
      .from("lessons")
      .select("status")
      .then(({ data }) => {
        const c: Record<string, number> = {};
        for (const r of data ?? []) c[r.status] = (c[r.status] ?? 0) + 1;
        setCounts(c);
      });
  }, []);

  useEffect(() => {
    setRows(null);
    supabase!
      .from("lessons")
      .select("id, slug, title, status, is_premium, generated_by, review_notes, updated_at, version, verses(ref), books(title)")
      .eq("status", status)
      .order("sort_order")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        setRows((data as unknown as Row[]) ?? []);
      });
  }, [status]);

  return (
    <main>
      <h1>Review queue</h1>
      <p className="muted">
        AI-drafted lessons arrive as <b>draft</b>. Nothing reaches readers until an editor approves and publishes it.
      </p>
      <div className="row tabs">
        {STATUSES.map((s) => (
          <button key={s} className={s === status ? "active" : ""} onClick={() => setStatus(s)}>
            {s.replace("_", " ")} ({counts[s] ?? 0})
          </button>
        ))}
      </div>
      {error && <p style={{ color: "var(--danger)" }}>{error}</p>}
      <div className="card" style={{ marginTop: 16 }}>
        {!rows ? (
          <p className="muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="muted">No lessons in this state.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Ref</th><th>Title</th><th>Flags</th><th>Source</th><th>Updated</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const flagged = (r.review_notes ?? "").match(/\[(error|warning)\]/g)?.length ?? 0;
                return (
                  <tr key={r.id}>
                    <td>{r.books?.title} {r.verses?.ref}</td>
                    <td><Link href={`/lessons/${r.id}`}>{r.title}</Link>{r.is_premium && <> <span className="badge">Plus</span></>}</td>
                    <td>{flagged ? <span className="badge rejected">{flagged} check{flagged > 1 ? "s" : ""}</span> : <span className="muted">none</span>}</td>
                    <td className="muted">{r.generated_by?.startsWith("pipeline:") ? "AI draft" : "Editor"} · v{r.version}</td>
                    <td className="muted">{new Date(r.updated_at).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
