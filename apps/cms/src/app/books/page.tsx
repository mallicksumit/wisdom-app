"use client";
/** Books are hidden from readers until published here (their lessons need publishing too). */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Book {
  id: string;
  slug: string;
  title: string;
  status: string;
  is_selection: boolean;
}

export default function Books() {
  const [rows, setRows] = useState<Book[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => {
    supabase!.from("books").select("id, slug, title, status, is_selection").order("sort_order").then(({ data }) => setRows((data as Book[]) ?? []));
  }, []);
  useEffect(load, [load]);

  const setStatus = async (b: Book, status: string) => {
    const { error } = await supabase!.from("books").update({ status }).eq("id", b.id);
    setMsg(error ? error.message : `${b.title} is now ${status}.`);
    load();
  };

  return (
    <main>
      <h1>Books</h1>
      <p className="muted">Readers see a book only when it is published, and only its published lessons.</p>
      {msg && <p>{msg}</p>}
      <div className="card">
        {!rows ? <p className="muted">Loading…</p> : (
          <table>
            <thead><tr><th>Book</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td>{b.title}{b.is_selection && <span className="muted"> · selections</span>}</td>
                  <td><span className={`badge ${b.status}`}>{b.status}</span></td>
                  <td>
                    {b.status === "published"
                      ? <button onClick={() => setStatus(b, "draft")}>Unpublish</button>
                      : <button className="primary" onClick={() => setStatus(b, "published")}>Publish</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
