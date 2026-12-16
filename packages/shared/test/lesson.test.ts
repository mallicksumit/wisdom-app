import { describe, expect, it } from "vitest";
import { checkDraft, hasErrors, LessonDraftSchema, type LessonDraft } from "../src";

const base: LessonDraft = {
  title: "When you are afraid of making the wrong decision",
  working_translation: "Your right is to the action alone.",
  context: "Arjuna has put down his bow.",
  simple_meaning: "Do your part well.",
  deeper_meaning: "Commentators call this karma yoga.",
  modern_application: "Prepare for the interview, hold the result lightly.",
  reflection_question: "What can you control today?",
  audio_script: Array(320).fill("word").join(" "),
  topics: ["fear-of-failure"],
  related_refs: ["2.48"],
  editor_notes: "",
};
const opts = { knownRefs: new Set(["2.47", "2.48"]), selfRef: "2.47" };

describe("checkDraft", () => {
  it("accepts a well-formed draft", () => {
    expect(LessonDraftSchema.parse(base)).toBeTruthy();
    expect(checkDraft(base, opts)).toEqual([]);
  });
  it("rejects invented related verses and self references", () => {
    const issues = checkDraft({ ...base, related_refs: ["2.47", "19.1"] }, opts);
    expect(issues.map((i) => i.message)).toEqual([
      "Related ref 2.47 is the lesson's own verse.",
      "Related ref 19.1 does not exist in the source text.",
    ]);
    expect(hasErrors(issues)).toBe(true);
  });
  it("requires the reflection to be a question", () => {
    expect(hasErrors(checkDraft({ ...base, reflection_question: "Think about it." }, opts))).toBe(true);
  });
  it("warns on overclaims and odd audio length", () => {
    const issues = checkDraft({ ...base, deeper_meaning: "This is the only meaning.", audio_script: "too short" }, opts);
    expect(issues.filter((i) => i.severity === "warning")).toHaveLength(2);
    expect(hasErrors(issues)).toBe(false);
  });
  it("rejects topics outside the allowed list", () => {
    expect(() => LessonDraftSchema.parse({ ...base, topics: ["astrology"] })).toThrow();
  });
});

import { canTransition } from "../src";
describe("workflow", () => {
  it("never lets a draft jump straight to published", () => {
    expect(canTransition("draft", "published")).toBe(false);
    expect(canTransition("in_review", "published")).toBe(false);
    expect(canTransition("approved", "published")).toBe(true);
  });
});
