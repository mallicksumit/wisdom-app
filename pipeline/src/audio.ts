/**
 * Step 4: batch audio narration for APPROVED lessons.
 *
 * Audio is generated once per lesson version and stored, never on demand.
 * Recitation of the original Sanskrit is NOT generated here: original-language
 * recitation needs human recording or a separately reviewed voice.
 *
 * Providers are pluggable. "dry-run" writes nothing and reports what would be
 * generated, so the pipeline can be tested without a paid TTS account.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export interface TtsProvider {
  name: string;
  synthesize(text: string, language: string): Promise<{ audio: Uint8Array; contentType: string; voice: string }>;
}

export const dryRunProvider: TtsProvider = {
  name: "dry-run",
  async synthesize() {
    return { audio: new Uint8Array(), contentType: "audio/mpeg", voice: "none" };
  },
};

/** ElevenLabs text-to-speech. Test pronunciation per language before relying on it. */
export function elevenLabsProvider(): TtsProvider {
  const key = process.env.ELEVENLABS_API_KEY;
  const voice = process.env.ELEVENLABS_VOICE_ID;
  const model = process.env.ELEVENLABS_MODEL_ID ?? "eleven_multilingual_v2";
  if (!key || !voice) throw new Error("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID.");
  return {
    name: "elevenlabs",
    async synthesize(text) {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({ text, model_id: model }),
      });
      if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
      return { audio: new Uint8Array(await res.arrayBuffer()), contentType: "audio/mpeg", voice };
    },
  };
}

export async function generateAudio(db: SupabaseClient, provider: TtsProvider, opts: { book?: string; limit?: number }) {
  let query = db
    .from("lessons")
    .select("id, slug, language, version, audio_script, books!inner(slug)")
    .eq("status", "approved")
    .not("audio_script", "is", null)
    .limit(opts.limit ?? 50);
  if (opts.book) query = query.eq("books.slug", opts.book);
  const { data: lessons, error } = await query;
  if (error) throw new Error(error.message);

  const report: string[] = [];
  for (const l of lessons ?? []) {
    const path = `narration/${l.language}/${l.slug}.v${l.version}.mp3`;
    const { data: existing } = await db.from("audio_assets").select("id").eq("storage_path", path).maybeSingle();
    if (existing) {
      report.push(`skip ${l.slug} (already has ${path})`);
      continue;
    }
    if (provider.name === "dry-run") {
      report.push(`would generate ${path} (${l.audio_script.split(/\s+/).length} words)`);
      continue;
    }
    const out = await provider.synthesize(l.audio_script, l.language);
    const up = await db.storage.from("audio").upload(path, out.audio, { contentType: out.contentType, upsert: false });
    if (up.error) throw new Error(`upload ${path}: ${up.error.message}`);
    const ins = await db.from("audio_assets").insert({
      lesson_id: l.id,
      kind: "narration",
      language: l.language,
      storage_path: path,
      voice: out.voice,
      provider: provider.name,
      status: "draft", // an editor listens and publishes it in the CMS
    });
    if (ins.error) throw new Error(ins.error.message);
    report.push(`generated ${path}`);
  }
  return report;
}
