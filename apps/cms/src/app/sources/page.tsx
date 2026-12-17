"use client";
/** Licence register: every text, translation and recording must point to one of these. */
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Source {
  id: string;
  slug: string;
  title: string;
  translator: string | null;
  language: string;
  license: string;
  license_notes: string | null;
  url: string | null;
  verified_by: string | null;
  verified_at: string | null;
}

export default function Sources() {
  const [rows, setRows] = useState<Source[] | null>(null);
  useEffect(() => {
    supabase!.from("sources").select("*").order("created_at").then(({ data }) => setRows((data as Source[]) ?? []));
  }, []);

  return (
    <main>
      <h1>Sources &amp; licences</h1>
      <p className="muted">
        Ancient texts may be public domain while modern translations, commentaries and recordings may not be. Record the
        licence of every asset before publishing.
      </p>
      <div className="card">
        {!rows ? (
          <p className="muted">Loading…</p>
        ) : (
          <table>
            <thead>
              <tr><th>Source</th><th>Language</th><th>Licence</th><th>Notes</th><th>Verified</th></tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td>{s.url ? <a href={s.url}>{s.title}</a> : s.title}{s.translator && <div className="muted">{s.translator}</div>}</td>
                  <td>{s.language}</td>
                  <td><span className={`badge ${s.license === "unknown" ? "rejected" : "published"}`}>{s.license.replace("_", " ")}</span></td>
                  <td className="muted">{s.license_notes}</td>
                  <td className="muted">{s.verified_by ? `${s.verified_by}, ${s.verified_at}` : "Not yet"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
