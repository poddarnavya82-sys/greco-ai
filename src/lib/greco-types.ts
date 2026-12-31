import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

export const KINDS = [
  "course",
  "notes",
  "notebook",
  "report",
  "mindmap",
  "infographic",
  "poster",
  "presentation",
] as const;
export type Kind = (typeof KINDS)[number];

export function isKind(value: string): value is Kind {
  return (KINDS as readonly string[]).includes(value);
}

export const KIND_LABEL: Record<Kind, string> = {
  course: "Course",
  notes: "Notes",
  notebook: "Notebook",
  report: "Report",
  mindmap: "Mind map",
  infographic: "Infographic",
  poster: "Poster",
  presentation: "Presentation",
};

export const KIND_EMOJI: Record<Kind, string> = {
  course: "🎓",
  notes: "📝",
  notebook: "📒",
  report: "📊",
  mindmap: "🧠",
  infographic: "📈",
  poster: "🎨",
  presentation: "🖥️",
};

const str = z.string().default("");

export const resourceSchema = z.object({
  title: str,
  url: str,
  type: z.enum(["free", "paid"]).catch("free"),
  note: str,
});
export const todoSchema = z.object({ text: str, done: z.boolean().default(false) });
export const moduleSchema = z.object({
  title: str,
  timeframe: str,
  summary: str,
  lessons: z.array(z.string()).default([]),
  todos: z.array(todoSchema).default([]),
  resources: z.array(resourceSchema).default([]),
});
export const courseSchema = z.object({
  summary: str,
  duration: str,
  level: str,
  modules: z.array(moduleSchema).default([]),
});
export type CourseData = z.infer<typeof courseSchema>;
export type CourseModule = z.infer<typeof moduleSchema>;

/** How far a learner is through a course's to-do lists. A certificate needs every to-do ticked. */
export function courseProgress(course: CourseData): {
  done: number;
  total: number;
  percent: number;
  complete: boolean;
} {
  const todos = course.modules.flatMap((m) => m.todos);
  const done = todos.filter((t) => t.done).length;
  const total = todos.length;
  const complete = total > 0 && done === total;
  return { done, total, percent: total === 0 ? 0 : complete ? 100 : Math.floor((done / total) * 100), complete };
}

export const sectionSchema = z.object({
  emoji: str,
  heading: str,
  body: str,
  keyPoints: z.array(z.string()).default([]),
});
export const pagesSchema = z.object({
  subtitle: str,
  sections: z.array(sectionSchema).default([]),
});
export type PagesData = z.infer<typeof pagesSchema>;

export const mindmapSchema = z.object({
  branches: z
    .array(z.object({ label: str, children: z.array(z.string()).default([]) }))
    .default([]),
});
export type MindmapData = z.infer<typeof mindmapSchema>;

export const infographicSchema = z.object({
  subtitle: str,
  stats: z.array(z.object({ value: str, label: str })).default([]),
  bars: z.array(z.object({ label: str, value: z.number().catch(0) })).default([]),
  donut: z.object({ percent: z.number().catch(0), label: str }).default({ percent: 0, label: "" }),
  steps: z.array(z.object({ emoji: str, title: str, text: str })).default([]),
  takeaway: str,
});
export type InfographicData = z.infer<typeof infographicSchema>;

export const posterSchema = z.object({
  emoji: str,
  headline: str,
  tagline: str,
  bullets: z.array(z.string()).default([]),
  footer: str,
});
export type PosterData = z.infer<typeof posterSchema>;

export const presentationSchema = z.object({
  subtitle: str,
  slides: z
    .array(z.object({ emoji: str, title: str, bullets: z.array(z.string()).default([]), notes: str }))
    .default([]),
});
export type PresentationData = z.infer<typeof presentationSchema>;

/** Reads stored content leniently: anything unreadable becomes an empty document. */
export function readData<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data ?? {});
  return parsed.success ? parsed.data : schema.parse({});
}

export type CreationSummary = { id: string; kind: Kind; title: string; updatedAt: string };
export type Creation = CreationSummary & { data: Json; editable: boolean };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  authorName: string;
  content: string;
  creations: CreationSummary[];
  createdAt: string;
};

export type Conversation = {
  id: string;
  title: string;
  roomCode: string | null;
  updatedAt: string;
};

export type ChatEvent =
  | { t: "status"; label: string }
  | { t: "delta"; text: string }
  | { t: "creation"; creation: CreationSummary }
  | { t: "done"; messageId: string }
  | { t: "error"; message: string };
