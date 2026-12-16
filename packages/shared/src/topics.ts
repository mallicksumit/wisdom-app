/**
 * Life situations shown in Discover. The pipeline may only tag lessons with
 * these slugs; editors add new ones through the CMS/seed, never ad hoc.
 */
export const TOPICS = [
  { slug: "fear-of-failure", name: "Fear of failure", situation: "I am afraid of failure" },
  { slug: "career-confusion", name: "Career", situation: "I am confused about my career" },
  { slug: "relationships", name: "Relationships", situation: "I am struggling with relationships" },
  { slug: "loneliness", name: "Loneliness", situation: "I feel lonely" },
  { slug: "anger", name: "Anger", situation: "I cannot control my anger" },
  { slug: "grief", name: "Grief", situation: "I am dealing with grief" },
  { slug: "forgiveness", name: "Forgiveness", situation: "I am struggling to forgive someone" },
  { slug: "leadership", name: "Leadership", situation: "I want to become a better leader" },
  { slug: "discipline", name: "Discipline", situation: "I want to develop discipline" },
  { slug: "expectations", name: "Expectations", situation: "I am struggling with expectations" },
  { slug: "difficult-decisions", name: "Decisions", situation: "I have a difficult decision to make" },
  { slug: "anxiety", name: "Anxiety", situation: "I feel anxious and restless" },
  { slug: "duty", name: "Duty", situation: "I am torn about my responsibilities" },
  { slug: "detachment", name: "Letting go", situation: "I cannot stop worrying about outcomes" },
] as const;

export type TopicSlug = (typeof TOPICS)[number]["slug"];
export const TOPIC_SLUGS = TOPICS.map((t) => t.slug) as [TopicSlug, ...TopicSlug[]];
