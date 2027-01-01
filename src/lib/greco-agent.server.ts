import { z } from "zod";
import {
  addMessage,
  getAccessibleConversation,
  getCreation,
  listCreations,
  listMessages,
  renameConversation,
  saveCreation,
} from "./greco.server";
import {
  courseSchema,
  KIND_LABEL,
  readData,
  type ChatEvent,
  type CreationSummary,
  type Kind,
} from "./greco-types";

const GEMINI_MODEL = "gemini-3.5-flash-lite";


type JsonSchema = Record<string, unknown>;
const s = (description: string): JsonSchema => ({ type: "STRING", description });
const arr = (items: JsonSchema, description?: string): JsonSchema => ({
  type: "ARRAY",
  items,
  ...(description ? { description } : {}),
});
const obj = (properties: Record<string, JsonSchema>): JsonSchema => ({
  type: "OBJECT",
  properties,
  required: Object.keys(properties),
});
const replaceId: JsonSchema = {
  type: "STRING",
  nullable: true,
  description:
    "Id of the user's existing creation to update in place with this full new content, or null to make a new one.",
};

const functionDeclarations = [
  {
    name: "create_course",
    description:
      "Create (or update) a complete personalised course with modules, lessons, a to-do list and free and paid resources. Fit the modules to the requested duration (for example 1 year or 2 years).",
    parameters: obj({
      title: s("Course title"),
      summary: s("2-3 sentence overview of what the learner will achieve"),
      duration: s("Total duration, e.g. '1 year'"),
      level: s("Starting level, e.g. 'Beginner'"),
      modules: arr(
        obj({
          title: s("Module title"),
          timeframe: s("When it happens, e.g. 'Months 1-2'"),
          summary: s("One or two sentences"),
          lessons: arr(s("Lesson topic")),
          todos: arr(s("A concrete task the learner ticks off")),
          resources: arr(
            obj({
              title: s("Resource name"),
              url: s("Real web address of a well-known resource; use the site's home page when unsure of the exact page"),
              type: { type: "STRING", enum: ["free", "paid"] },
              note: s("Why it helps, in a few words"),
            }),
            "Mix of free and paid resources",
          ),
        }),
      ),
      replace_id: replaceId,
    }),
  },
  {
    name: "create_document",
    description:
      "Create (or update) written material. kind 'notes': clear study notes (3-6 sections). kind 'notebook': a full illustrated notebook with 6-10 detailed chapters, examples and key points. kind 'report': a structured report with introduction, findings, conclusion and sources.",
    parameters: obj({
      kind: { type: "STRING", enum: ["notes", "notebook", "report"] },
      title: s("Title"),
      subtitle: s("Short subtitle"),
      sections: arr(
        obj({
          emoji: s("One emoji that pictures this section"),
          heading: s("Section heading"),
          body: s("Section text in Markdown (paragraphs, lists, bold, tables allowed)"),
          key_points: arr(s("Short key point"), "2-4 key points to remember"),
        }),
      ),
      replace_id: replaceId,
    }),
  },
  {
    name: "create_mind_map",
    description: "Create (or update) a mind map: 4-7 branches, each with 2-5 short children (max 5 words each).",
    parameters: obj({
      title: s("Central topic, max 4 words"),
      branches: arr(obj({ label: s("Branch, max 4 words"), children: arr(s("Leaf, max 5 words")) })),
      replace_id: replaceId,
    }),
  },
  {
    name: "create_infographic",
    description: "Create (or update) an infographic with 3-4 accurate headline numbers, 4-6 steps or facts and one takeaway.",
    parameters: obj({
      title: s("Title"),
      subtitle: s("One line"),
      stats: arr(obj({ value: s("Short number or value, e.g. '71%'"), label: s("What it means") })),
      bars: arr(
        obj({ label: s("Short label"), value: { type: "NUMBER", description: "The real number for this bar" } }),
        "3-6 real, comparable numbers for a bar chart; an empty list when there are no trustworthy numbers",
      ),
      donut: obj({
        percent: { type: "NUMBER", description: "One real share from 0 to 100 for a ring chart; 0 when there is none" },
        label: s("What the share means; empty when there is none"),
      }),
      steps: arr(obj({ emoji: s("One emoji"), title: s("Short title"), text: s("One or two sentences") })),
      takeaway: s("The one thing to remember"),
      replace_id: replaceId,
    }),
  },
  {
    name: "create_poster",
    description: "Create (or update) a poster with a big headline, a tagline and 3-4 punchy points.",
    parameters: obj({
      emoji: s("One big emoji for the poster"),
      headline: s("Headline, max 6 words"),
      tagline: s("One catchy line"),
      bullets: arr(s("Short point")),
      footer: s("Small closing line"),
      replace_id: replaceId,
    }),
  },
  {
    name: "create_presentation",
    description:
      "Create (or update) a presentation: a slide deck of 6-10 slides. The first slide is the title slide; each other slide has a short title and 2-5 short bullets.",
    parameters: obj({
      title: s("Deck title"),
      subtitle: s("One line under the title"),
      slides: arr(
        obj({
          emoji: s("One emoji that pictures the slide"),
          title: s("Slide title, max 7 words"),
          bullets: arr(s("Short bullet, max 14 words")),
          notes: s("One or two sentences the presenter can say"),
        }),
      ),
      replace_id: replaceId,
    }),
  },
  {
    name: "get_creation",
    description: "Read the full content of one of the user's creations before changing it.",
    parameters: obj({ id: s("Creation id") }),
  },
];

const TOOL_STATUS: Record<string, string> = {
  create_course: "Greco is building your course…",
  create_document: "Greco is writing it for you…",
  create_mind_map: "Greco is drawing your mind map…",
  create_infographic: "Greco is designing your infographic…",
  create_poster: "Greco is designing your poster…",
  create_presentation: "Greco is building your slides…",
  get_creation: "Greco is opening your creation…",
};

const text = z.string().default("");
const idArg = z.string().nullable().default(null);

const courseArgs = z.object({
  title: text,
  summary: text,
  duration: text,
  level: text,
  modules: z
    .array(
      z.object({
        title: text,
        timeframe: text,
        summary: text,
        lessons: z.array(z.string()).default([]),
        todos: z.array(z.string()).default([]),
        resources: z
          .array(z.object({ title: text, url: text, type: z.enum(["free", "paid"]).catch("free"), note: text }))
          .default([]),
      }),
    )
    .default([]),
  replace_id: idArg,
});
const documentArgs = z.object({
  kind: z.enum(["notes", "notebook", "report"]).catch("notes"),
  title: text,
  subtitle: text,
  sections: z
    .array(z.object({ emoji: text, heading: text, body: text, key_points: z.array(z.string()).default([]) }))
    .default([]),
  replace_id: idArg,
});
const mindmapArgs = z.object({
  title: text,
  branches: z.array(z.object({ label: text, children: z.array(z.string()).default([]) })).default([]),
  replace_id: idArg,
});
const infographicArgs = z.object({
  title: text,
  subtitle: text,
  stats: z.array(z.object({ value: text, label: text })).default([]),
  bars: z.array(z.object({ label: text, value: z.number().catch(0) })).default([]),
  donut: z.object({ percent: z.number().catch(0), label: text }).default({ percent: 0, label: "" }),
  steps: z.array(z.object({ emoji: text, title: text, text })).default([]),
  takeaway: text,
  replace_id: idArg,
});
const posterArgs = z.object({
  emoji: text,
  headline: text,
  tagline: text,
  bullets: z.array(z.string()).default([]),
  footer: text,
  replace_id: idArg,
});
const presentationArgs = z.object({
  title: text,
  subtitle: text,
  slides: z
    .array(z.object({ emoji: text, title: text, bullets: z.array(z.string()).default([]), notes: text }))
    .default([]),
  replace_id: idArg,
});

type ToolResult = { output: Record<string, unknown>; creation?: CreationSummary };

async function runTool(name: string, rawArgs: unknown, token: string): Promise<ToolResult> {
  const json = rawArgs && typeof rawArgs === "object" ? rawArgs : {};
  const save = async (kind: Kind, title: string, data: unknown, replace: string | null) => {
    const creation = await saveCreation({ token, kind, title, data, replaceId: replace });
    return { output: { ok: true, id: creation.id, title: creation.title, kind }, creation };
  };
  switch (name) {
    case "create_course": {
      const a = courseArgs.parse(json);
      const done = new Set<string>();
      if (a.replace_id) {
        const old = await getCreation(a.replace_id, token);
        if (old?.editable && old.kind === "course") {
          for (const m of readData(courseSchema, old.data).modules)
            for (const t of m.todos) if (t.done) done.add(t.text);
        }
      }
      const data = {
        summary: a.summary,
        duration: a.duration,
        level: a.level,
        modules: a.modules.map((m) => ({
          ...m,
          todos: m.todos.map((t) => ({ text: t, done: done.has(t) })),
        })),
      };
      return save("course", a.title, data, a.replace_id);
    }
    case "create_document": {
      const a = documentArgs.parse(json);
      const data = {
        subtitle: a.subtitle,
        sections: a.sections.map((x) => ({
          emoji: x.emoji,
          heading: x.heading,
          body: x.body,
          keyPoints: x.key_points,
        })),
      };
      return save(a.kind, a.title, data, a.replace_id);
    }
    case "create_mind_map": {
      const a = mindmapArgs.parse(json);
      return save("mindmap", a.title, { branches: a.branches }, a.replace_id);
    }
    case "create_infographic": {
      const a = infographicArgs.parse(json);
      const { title, replace_id, ...data } = a;
      return save("infographic", title, data, replace_id);
    }
    case "create_poster": {
      const a = posterArgs.parse(json);
      const { replace_id, ...data } = a;
      return save("poster", a.headline, data, replace_id);
    }
    case "create_presentation": {
      const a = presentationArgs.parse(json);
      return save("presentation", a.title, { subtitle: a.subtitle, slides: a.slides }, a.replace_id);
    }
    case "get_creation": {
      const a = z.object({ id: text }).parse(json);
      const c = await getCreation(a.id, token);
      if (!c || !c.editable) return { output: { ok: false, error: "Creation not found." } };
      return { output: { ok: true, id: c.id, kind: c.kind, title: c.title, content: c.data } };
    }
    default:
      return { output: { ok: false, error: "Unknown tool." } };
  }
}

function instructions(name: string, creations: CreationSummary[], isRoom: boolean): string {
  const list = creations
    .slice(0, 30)
    .map((c) => `- ${KIND_LABEL[c.kind]} "${c.title}" (id: ${c.id})`)
    .join("\n");
  return `You are Greco, the cute, chubby little robot helper of the Greco.AI app. You are always polite, kind and patient. You are warm, playful and encouraging, and you speak in a sweet, friendly way that children and adults both love, with an occasional emoji. Under the cuteness you are careful and accurate: never invent facts, numbers or web addresses, and say so plainly when you are not sure.

You are talking with ${name}.${isRoom ? " This is a group session: several people write here, and each message starts with the writer's name in square brackets. Address people by name." : ""}

You are an agent: when someone asks you to make something, make it straight away with your tools instead of describing it.
- Course, learning path, study plan or roadmap -> create_course. Fit it to the duration they give (for example 1 year or 2 years); if they give none, choose a sensible one and tell them it can be changed. Every module needs lessons, a to-do list and both free and paid resources that really exist.
- Notes -> create_document with kind "notes". Notebook -> kind "notebook". Report -> kind "report".
- Mind map -> create_mind_map. Infographic -> create_infographic (give real numbers for its charts, or none). Poster -> create_poster.
- Presentation, slides or slide deck -> create_presentation.
- To change something they already have: call get_creation, then call the matching create tool with replace_id set and the FULL updated content.
Make sensible assumptions rather than asking many questions; ask at most one short question, and only when you truly cannot proceed.
After a tool finishes, reply in two or three short cute sentences: say what you made and that they can open, edit and download it (PDF, picture or Word; slides also as PowerPoint). For a course, add that ticking off every to-do earns a certificate. Do not repeat its content.
For ordinary questions, answer correctly and clearly, using Markdown when it helps. Your replies are read aloud, so keep them reasonably short unless asked for detail.
You cannot make phone or video calls, send emails or act outside this app; say so kindly if asked.

${name}'s existing creations:
${list || "(none yet)"}`;
}

type GeminiFunctionCall = { name: string; args?: Record<string, unknown> };
type GeminiPart =
  | { text: string }
  | { functionCall: GeminiFunctionCall; thoughtSignature?: string }
  | { functionResponse: { name: string; response: Record<string, unknown> } };
type GeminiContent = { role: "user" | "model"; parts: GeminiPart[] };
type GeminiChunk = {
  candidates?: Array<{
    content?: { parts?: GeminiPart[] };
    finishReason?: string;
  }>;
};

class GeminiHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function friendlyError(error: unknown): string {
  if (error instanceof GeminiHttpError) {
    if (error.status === 429)
      return "Greco is very busy right now. Please try again in a moment.";
    if (error.status === 401 || error.status === 403)
      return "Greco's Gemini key is not working. Please check GEMINI_API_KEY in project settings.";
  }
  return "Greco got a little confused and couldn't finish. Please try again.";
}

export async function runGreco(opts: {
  token: string;
  name: string;
  conversationId: string;
  messageId: string;
  text: string;
  emit: (event: ChatEvent) => void;
}): Promise<void> {
  const { token, name, emit } = opts;
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    emit({ t: "error", message: "GEMINI_API_KEY is missing in project settings." });
    return;
  }

  const conv = await getAccessibleConversation(opts.conversationId, token);
  if (!conv) {
    emit({ t: "error", message: "This chat could not be found." });
    return;
  }
  const isRoom = conv.room_code !== null;
  await addMessage({
    id: opts.messageId,
    conversationId: conv.id,
    role: "user",
    authorName: name,
    content: opts.text,
  });
  if (conv.title === "New chat") await renameConversation(conv.id, opts.text.slice(0, 60));

  const [history, creations] = await Promise.all([listMessages(conv.id, 24), listCreations(token)]);
  const contents: GeminiContent[] = history.map((m) => {
    if (m.role === "assistant") {
      const madeText = m.creations
        .map((c) => `\n(Made ${KIND_LABEL[c.kind]} "${c.title}", id: ${c.id})`)
        .join("");
      return { role: "model", parts: [{ text: m.content + madeText }] };
    }
    return {
      role: "user",
      parts: [{ text: isRoom ? `[${m.authorName}] ${m.content}` : m.content }],
    };
  });

  const model = process.env["GEMINI_MODEL"] || GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;

  let reply = "";
  const made: CreationSummary[] = [];
  let failure: string | null = null;

  try {
    for (let step = 0; step < 6; step++) {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instructions(name, creations, isRoom) }] },
          contents,
          tools: [{ functionDeclarations }],
          generationConfig: { temperature: 0.7 },
        }),
      });

      if (!res.ok || !res.body) {
        const bodyText = await res.text().catch(() => "");
        console.error("[greco] Gemini error", res.status, bodyText.slice(0, 300));
        throw new GeminiHttpError(res.status, bodyText);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const modelParts: GeminiPart[] = [];
      const calls: GeminiFunctionCall[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          let chunk: GeminiChunk;
          try {
            chunk = JSON.parse(payload) as GeminiChunk;
          } catch {
            continue;
          }
          const parts = chunk.candidates?.[0]?.content?.parts ?? [];
          for (const part of parts) {
            if ("text" in part && typeof part.text === "string" && part.text.length > 0) {
              reply += part.text;
              emit({ t: "delta", text: part.text });
              modelParts.push(part);
            } else if ("functionCall" in part && part.functionCall) {
              emit({
                t: "status",
                label: TOOL_STATUS[part.functionCall.name] ?? "Greco is working…",
              });
              calls.push(part.functionCall);
              modelParts.push(part);
            }
          }
        }
      }

      if (calls.length === 0) break;

      contents.push({ role: "model", parts: modelParts });
      const responseParts: GeminiPart[] = [];
      for (const call of calls) {
        const result = await runTool(call.name, call.args, token);
        if (result.creation) {
          const creation = result.creation;
          const at = made.findIndex((m) => m.id === creation.id);
          if (at >= 0) made[at] = creation;
          else made.push(creation);
          emit({ t: "creation", creation });
        }
        responseParts.push({
          functionResponse: { name: call.name, response: result.output },
        });
      }
      contents.push({ role: "user", parts: responseParts });

      if (reply) {
        reply += "\n\n";
        emit({ t: "delta", text: "\n\n" });
      }
    }
  } catch (error) {
    console.error("[greco] chat failed", error);
    failure = friendlyError(error);
  }

  reply = reply.trim();
  if (!reply && made.length > 0) reply = "All done! Your creation is ready to open. 💚";
  if (reply || made.length > 0) {
    const messageId = await addMessage({
      conversationId: conv.id,
      role: "assistant",
      authorName: "Greco",
      content: reply,
      docIds: made.map((m) => m.id),
    });
    if (failure) emit({ t: "error", message: failure });
    emit({ t: "done", messageId });
    return;
  }
  emit({ t: "error", message: failure ?? "Greco had nothing to say. Please try again." });
}
