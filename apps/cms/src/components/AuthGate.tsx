"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isEditor, setIsEditor] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;
    supabase
      .from("profiles")
      .select("is_editor")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data }) => setIsEditor(!!data?.is_editor));
  }, [session]);

  if (!supabase)
    return (
      <main>
        <h1>Wisdom CMS</h1>
        <p>Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code>apps/cms/.env.local</code> (see README).</p>
      </main>
    );
  if (session === undefined) return <main className="muted">Loading…</main>;
  if (!session)
    return (
      <main style={{ maxWidth: 420 }}>
        <h1>Editor sign in</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const { error } = await supabase!.auth.signInWithPassword({ email, password });
            if (error) setError(error.message);
          }}>
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <p><button className="primary" type="submit">Sign in</button></p>
          {error && <p style={{ color: "var(--danger)" }}>{error}</p>}
        </form>
      </main>
    );
  if (isEditor === false)
    return (
      <main>
        <p>Signed in as {session.user.email}, but this account is not an editor. Ask an admin to set <code>profiles.is_editor</code>.</p>
        <button onClick={() => supabase!.auth.signOut()}>Sign out</button>
      </main>
    );

  return (
    <>
      <header className="top">
        <strong>Wisdom CMS</strong>
        <Link href="/">Review queue</Link>
        <Link href="/books">Books</Link>
        <Link href="/sources">Sources &amp; licences</Link>
        <span style={{ flex: 1 }} />
        <span className="muted">{session.user.email}</span>
        <button onClick={() => supabase!.auth.signOut()}>Sign out</button>
      </header>
      {children}
    </>
  );
}
