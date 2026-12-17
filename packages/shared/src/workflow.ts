import type { ContentStatus } from "./types";

/**
 * Editorial workflow. AI drafts start as 'draft'; only a human editor can move
 * a lesson to 'published', and the database requires a reviewer on publish.
 */
export const TRANSITIONS: Record<ContentStatus, { to: ContentStatus; label: string; needsNote?: boolean }[]> = {
  draft: [{ to: "in_review", label: "Send to review" }],
  in_review: [
    { to: "approved", label: "Approve" },
    { to: "rejected", label: "Reject", needsNote: true },
    { to: "draft", label: "Back to draft" },
  ],
  approved: [
    { to: "published", label: "Publish" },
    { to: "in_review", label: "Re-open review" },
  ],
  published: [{ to: "archived", label: "Unpublish" }],
  rejected: [{ to: "draft", label: "Re-open as draft" }],
  archived: [{ to: "draft", label: "Restore as draft" }],
};

export const canTransition = (from: ContentStatus, to: ContentStatus) =>
  TRANSITIONS[from].some((t) => t.to === to);
