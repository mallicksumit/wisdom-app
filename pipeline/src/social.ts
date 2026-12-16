/**
 * Step 5 (growth): turn an approved lesson into social content.
 *
 *  - A short-video script (Reels / Shorts, ~30-45 s) with a hook, drafted by Claude
 *    strictly from the lesson's own reviewed text.
 *  - A shareable quote card (SVG, 1080x1350) built deterministically from the
 *    verse translation. No AI involved, so nothing can be misquoted.
 *
 * Output goes to output/social/<book>/<lang>/<ref>/ for a human to review and
 * post. Nothing is posted automatically.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { OUTPUT_DIR } from "./corpus";
import { MODEL, type DraftRecord } from "./draft";
import { BOOKS } from "./books";

export const SocialPostSchema = z.object({
  hook: z.string().describe("First line spoken in the first 3 seconds. A question or tension from everyday life, max 15 words."),
  script: z
    .string()
    .describe("Voice-over for a 30-45 second vertical video, 80-110 words. Uses only ideas from the lesson. Ends by inviting viewers to read the full lesson in the app."),
  on_screen_text: z.array(z.string()).describe("3-5 short captions to overlay, in order, max 8 words each."),
  caption: z.string().describe("Post caption, 1-3 sentences, ends with the verse reference."),
  hashtags: z.array(z.string()).describe("4-8 relevant hashtags without '#'. No religious-comparison or divisive tags."),
});
export type SocialPost = z.infer<typeof SocialPostSchema>;

const SYSTEM = `You write short social videos for a learning app about ancient scripture and modern life.
Use ONLY the lesson text provided: never add new quotes, claims or verses. Be respectful of the tradition, avoid clickbait and fear, avoid claiming that the verse "proves" anything, and keep the tone warm and calm.`;

export async function draftSocial(client: Anthropic, rec: DraftRecord): Promise<SocialPost> {
  const book = BOOKS[rec.book]!;
  const d = rec.draft;
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "medium", format: betaZodOutputFormat(SocialPostSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `<lesson ref="${book.title} ${rec.ref}">
<title>${d.title}</title>
<translation>${d.working_translation}</translation>
<simple_meaning>${d.simple_meaning}</simple_meaning>
<modern_application>${d.modern_application}</modern_application>
<reflection>${d.reflection_question}</reflection>
</lesson>`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error(`Model declined social post for ${rec.ref}`);
  if (!response.parsed_output) throw new Error(`No parseable social post for ${rec.ref}`);
  return response.parsed_output;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Greedy word wrap for SVG text. */
export function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > maxChars && line) {
      lines.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function quoteCardSvg(opts: { quote: string; reference: string; title: string; brand?: string }): string {
  const W = 1080, H = 1350;
  const size = opts.quote.length > 220 ? 44 : opts.quote.length > 140 ? 52 : 60;
  const lines = wrap(`“${opts.quote}”`, Math.floor(1700 / size));
  const lh = Math.round(size * 1.45);
  const startY = Math.round(H / 2 - (lines.length * lh) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#F6F1E7"/>
  <rect x="48" y="48" width="${W - 96}" height="${H - 96}" fill="none" stroke="#B5651D" stroke-width="3" rx="28"/>
  <text x="${W / 2}" y="170" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="#6B6258">${esc(opts.title)}</text>
  ${lines
    .map((l, i) => `<text x="${W / 2}" y="${startY + i * lh}" text-anchor="middle" font-family="Georgia, serif" font-size="${size}" fill="#1F1B16">${esc(l)}</text>`)
    .join("\n  ")}
  <text x="${W / 2}" y="${H - 220}" text-anchor="middle" font-family="Georgia, serif" font-size="38" font-style="italic" fill="#B5651D">${esc(opts.reference)}</text>
  <text x="${W / 2}" y="${H - 120}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="30" letter-spacing="4" fill="#6B6258">${esc(opts.brand ?? "WISDOM · ONE VERSE AT A TIME")}</text>
</svg>
`;
}

export async function writeSocial(rec: DraftRecord, post: SocialPost | null) {
  const book = BOOKS[rec.book]!;
  const dir = join(OUTPUT_DIR, "social", rec.book, rec.language, rec.ref);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "quote-card.svg"),
    quoteCardSvg({ quote: rec.draft.working_translation, reference: `${book.title} ${rec.ref}`, title: rec.draft.title }),
  );
  if (post) {
    await writeFile(join(dir, "post.json"), JSON.stringify({ ref: rec.ref, lesson_title: rec.draft.title, ...post }, null, 2) + "\n");
    await writeFile(
      join(dir, "script.md"),
      `# ${rec.draft.title} (${book.title} ${rec.ref})\n\n**Hook:** ${post.hook}\n\n## Voice-over\n\n${post.script}\n\n## On-screen text\n\n${post.on_screen_text.map((t, i) => `${i + 1}. ${t}`).join("\n")}\n\n## Caption\n\n${post.caption}\n\n${post.hashtags.map((h) => `#${h}`).join(" ")}\n`,
    );
  }
  return dir;
}
