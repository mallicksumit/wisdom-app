/** Book-level metadata the pipeline needs for prompts and DB upserts. */
export interface BookMeta {
  slug: string;
  tradition: { slug: string; name: string };
  title: string;
  subtitle: string;
  context: string;
  original_language: string;
  section_label: string;
  is_selection: boolean;
}

export const BOOKS: Record<string, BookMeta> = {
  "bhagavad-gita": {
    slug: "bhagavad-gita",
    tradition: { slug: "hindu", name: "Hindu scriptures" },
    title: "Bhagavad Gita",
    subtitle: "The Song of the Lord",
    context:
      "A 700-verse dialogue in the Bhishma Parva of the Mahabharata. On the battlefield of Kurukshetra, the warrior Arjuna is overwhelmed by doubt about fighting his own relatives, and Krishna, his charioteer, responds with teachings on duty, action, knowledge and devotion. The frame narrator is Sanjaya, reporting to the blind king Dhritarashtra.",
    original_language: "sa",
    section_label: "Chapter",
    is_selection: false,
  },
};
