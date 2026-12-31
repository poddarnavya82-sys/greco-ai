import {
  courseSchema,
  infographicSchema,
  mindmapSchema,
  pagesSchema,
  posterSchema,
  presentationSchema,
  readData,
  type Kind,
} from "./greco-types";

export function fileSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "greco-creation";
}

/** Only real web links may become clickable. */
export function safeUrl(url: string): string | null {
  return /^https?:\/\/\S+$/i.test(url.trim()) ? url.trim() : null;
}

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (t: string) =>
  esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/`(.+?)`/g, "$1");
const list = (items: string[]) =>
  items.length ? `<ul>${items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>` : "";

/** Small Markdown subset (headings, lists, bold) for the Word download. */
function mdToHtml(md: string): string {
  const out: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) out.push(list(items));
    items = [];
  };
  for (const raw of md.split("\n")) {
    const line = raw.trim();
    const bullet = /^([-*]|\d+\.)\s+(.*)$/.exec(line);
    if (bullet) {
      items.push(bullet[2] ?? "");
      continue;
    }
    flush();
    if (!line) continue;
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    out.push(heading ? `<h3>${inline(heading[1] ?? "")}</h3>` : `<p>${inline(line)}</p>`);
  }
  flush();
  return out.join("");
}

function bodyHtml(kind: Kind, data: unknown): string {
  switch (kind) {
    case "course": {
      const c = readData(courseSchema, data);
      return (
        `<p>${inline(c.summary)}</p><p><b>Duration:</b> ${esc(c.duration)} &nbsp; <b>Level:</b> ${esc(c.level)}</p>` +
        c.modules
          .map((m, i) => {
            const res = (type: "free" | "paid") =>
              m.resources
                .filter((r) => r.type === type)
                .map((r) => {
                  const url = safeUrl(r.url);
                  const name = url ? `<a href="${esc(url)}">${esc(r.title)}</a>` : esc(r.title);
                  return `<li>${name}${r.note ? ` — ${esc(r.note)}` : ""}</li>`;
                })
                .join("");
            return (
              `<h2>Module ${i + 1}: ${esc(m.title)}</h2><p><i>${esc(m.timeframe)}</i></p><p>${inline(m.summary)}</p>` +
              `<h3>Lessons</h3>${list(m.lessons)}` +
              `<h3>To-do list</h3><ul>${m.todos.map((t) => `<li>${t.done ? "☑" : "☐"} ${esc(t.text)}</li>`).join("")}</ul>` +
              `<h3>Free resources</h3><ul>${res("free")}</ul><h3>Paid resources</h3><ul>${res("paid")}</ul>`
            );
          })
          .join("")
      );
    }
    case "notes":
    case "notebook":
    case "report": {
      const p = readData(pagesSchema, data);
      return (
        `<p><i>${esc(p.subtitle)}</i></p>` +
        p.sections
          .map(
            (s) =>
              `<h2>${esc(`${s.emoji} ${s.heading}`.trim())}</h2>${mdToHtml(s.body)}` +
              (s.keyPoints.length ? `<p><b>Key points</b></p>${list(s.keyPoints)}` : ""),
          )
          .join("")
      );
    }
    case "mindmap": {
      const m = readData(mindmapSchema, data);
      return m.branches.map((b) => `<h2>${esc(b.label)}</h2>${list(b.children)}`).join("");
    }
    case "infographic": {
      const g = readData(infographicSchema, data);
      return (
        `<p><i>${esc(g.subtitle)}</i></p>` +
        list([
          ...g.stats.map((s) => `**${s.value}** — ${s.label}`),
          ...g.bars.map((b) => `${b.label}: **${b.value}**`),
          ...(g.donut.label ? [`${g.donut.label}: **${g.donut.percent}%**`] : []),
        ]) +
        g.steps.map((s) => `<h3>${esc(`${s.emoji} ${s.title}`.trim())}</h3><p>${inline(s.text)}</p>`).join("") +
        `<p><b>${inline(g.takeaway)}</b></p>`
      );
    }
    case "poster": {
      const p = readData(posterSchema, data);
      return `<p><i>${esc(p.tagline)}</i></p>${list(p.bullets)}<p>${esc(p.footer)}</p>`;
    }
    case "presentation": {
      const p = readData(presentationSchema, data);
      return (
        `<p><i>${esc(p.subtitle)}</i></p>` +
        p.slides
          .map(
            (s, i) =>
              `<h2>Slide ${i + 1}: ${esc(s.title)}</h2>${list(s.bullets)}${s.notes ? `<p><i>${esc(s.notes)}</i></p>` : ""}`,
          )
          .join("")
      );
    }
  }
}

/** A page Word opens as a document. */
export function creationToDocHtml(kind: Kind, title: string, data: unknown): string {
  return `<html><head><meta charset="utf-8"><title>${esc(title)}</title></head><body style="font-family:Calibri,Arial,sans-serif"><h1>${esc(title)}</h1>${bodyHtml(kind, data)}<p style="color:gray">Made with Greco.AI</p></body></html>`;
}
