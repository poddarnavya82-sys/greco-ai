import { Check, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { safeUrl } from "@/lib/greco-export";
import {
  courseProgress,
  courseSchema,
  infographicSchema,
  KIND_LABEL,
  mindmapSchema,
  pagesSchema,
  posterSchema,
  presentationSchema,
  readData,
  type CourseData,
  type InfographicData,
  type Kind,
  type MindmapData,
  type PagesData,
  type PosterData,
  type PresentationData,
} from "@/lib/greco-types";
import { cn } from "@/lib/utils";
import { Md } from "./Md";

const setAt = <T,>(list: T[], i: number, value: T) => list.map((x, j) => (j === i ? value : x));
const dropAt = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);
const BRANCH = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];

/** Text that turns into a text box while editing. */
function Txt({ v, on, edit, label, className }: { v: string; on: (v: string) => void; edit: boolean; label: string; className?: string }) {
  if (!edit) return <>{v}</>;
  return (
    <textarea
      value={v}
      onChange={(e) => on(e.target.value)}
      rows={1}
      aria-label={label}
      placeholder={label}
      className={cn("greco-field", className)}
    />
  );
}

function Rm({ on, label }: { on: () => void; label: string }) {
  return (
    <button type="button" onClick={on} aria-label={label} className="shrink-0 rounded-full p-1 opacity-70 hover:bg-blush/50 hover:opacity-100">
      <X className="size-4" />
    </button>
  );
}

function Add({ on, children }: { on: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={on} className="mt-2 inline-flex items-center gap-1 rounded-full border border-dashed border-current px-3 py-1 text-sm font-bold opacity-80 hover:opacity-100">
      <Plus className="size-4" />
      {children}
    </button>
  );
}

/** A list of short lines, each editable and removable. */
function Lines({ items, on, edit, label, className, bullet }: { items: string[]; on: (v: string[]) => void; edit: boolean; label: string; className?: string; bullet?: ReactNode }) {
  return (
    <div>
      <ul className={cn("space-y-1.5", className)}>
        {items.map((item, i) => (
          <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
            <span className="mt-0.5">{bullet ?? "•"}</span>
            <span className="min-w-0"><Txt v={item} on={(v) => on(setAt(items, i, v))} edit={edit} label={label} /></span>
            {edit ? <Rm on={() => on(dropAt(items, i))} label={`Remove ${label}`} /> : <span />}
          </li>
        ))}
      </ul>
      {edit ? <Add on={() => on([...items, ""])}>Add {label}</Add> : null}
    </div>
  );
}

function Band({ kind, title, setTitle, edit, children }: { kind: Kind; title: string; setTitle: (v: string) => void; edit: boolean; children?: ReactNode }) {
  return (
    <header data-block className="bg-aurora px-5 py-7 text-snow sm:px-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary-glow">Greco.AI · {KIND_LABEL[kind]}</p>
      <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
        <Txt v={title} on={setTitle} edit={edit} label="Title" />
      </h1>
      {children}
    </header>
  );
}

export function Ring({ percent, className }: { percent: number; className?: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative size-20 shrink-0", className)} role="img" aria-label={`${percent}% done`}>
      <svg viewBox="0 0 64 64" className="size-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-snow-border" />
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-pine" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, Math.max(0, percent)) / 100)} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-base font-extrabold text-pine-deep">{percent}%</span>
    </div>
  );
}

type ViewProps<T> = { title: string; setTitle: (v: string) => void; data: T; set: (d: T) => void; edit: boolean };

function CourseView({ title, setTitle, data, set, edit, onTick, canTick }: ViewProps<CourseData> & { onTick: (module: number, todo: number) => void; canTick: boolean }) {
  const progress = courseProgress(data);
  const setModule = (i: number, patch: Partial<CourseData["modules"][number]>) => {
    const current = data.modules[i];
    if (current) set({ ...data, modules: setAt(data.modules, i, { ...current, ...patch }) });
  };
  let number = 0;
  return (
    <>
      <Band kind="course" title={title} setTitle={setTitle} edit={edit}>
        <p className="mt-3 text-base text-snow/90"><Txt v={data.summary} on={(v) => set({ ...data, summary: v })} edit={edit} label="Summary" /></p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
          <span className="rounded-full bg-snow/20 px-3 py-1">⏳ <Txt v={data.duration} on={(v) => set({ ...data, duration: v })} edit={edit} label="Duration" className="w-32!" /></span>
          <span className="rounded-full bg-snow/20 px-3 py-1">🌱 <Txt v={data.level} on={(v) => set({ ...data, level: v })} edit={edit} label="Level" className="w-32!" /></span>
        </div>
      </Band>
      <div className="space-y-4 p-4 sm:p-8">
        <section data-block className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-snow-muted p-4">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold uppercase tracking-wide text-pine-deep">Course action plan</h2>
            <p className="text-sm">{progress.done} of {progress.total} to-dos done. Tick them off as you go{progress.complete ? " — you finished!" : " to earn your certificate."}</p>
          </div>
          <Ring percent={progress.percent} />
        </section>
        {data.modules.map((m, mi) => (
          <section key={mi} data-block className="rounded-2xl border border-snow-border p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide">
              <span className="rounded-full bg-pine px-3 py-1 text-snow">Module {mi + 1}</span>
              <span className="text-pine"><Txt v={m.timeframe} on={(v) => setModule(mi, { timeframe: v })} edit={edit} label="Timeframe" /></span>
              {edit ? <span className="ml-auto"><Rm on={() => set({ ...data, modules: dropAt(data.modules, mi) })} label="Remove module" /></span> : null}
            </div>
            <h3 className="mt-2 text-xl font-extrabold text-pine-deep"><Txt v={m.title} on={(v) => setModule(mi, { title: v })} edit={edit} label="Module title" /></h3>
            <p className="mt-1 text-sm"><Txt v={m.summary} on={(v) => setModule(mi, { summary: v })} edit={edit} label="Module summary" /></p>

            <h4 className="mt-4 text-sm font-extrabold uppercase tracking-wide text-pine">Lessons</h4>
            <Lines items={m.lessons} on={(v) => setModule(mi, { lessons: v })} edit={edit} label="lesson" className="mt-1 text-sm" bullet="📖" />

            <h4 className="mt-4 text-sm font-extrabold uppercase tracking-wide text-pine">To-do list</h4>
            <ul className="mt-1 space-y-1.5">
              {m.todos.map((t, ti) => {
                number += 1;
                return (
                  <li key={ti} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 text-sm">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={t.done}
                      aria-label={t.text || "To-do"}
                      disabled={!canTick}
                      onClick={() => onTick(mi, ti)}
                      className={cn("mt-0.5 grid size-6 place-items-center rounded-md border-2 border-pine transition-colors", t.done ? "bg-pine text-snow" : "bg-snow")}
                    >
                      {t.done ? <Check className="size-4" strokeWidth={3} /> : null}
                    </button>
                    <span className={cn("min-w-0", t.done && !edit && "text-snow-foreground/60 line-through")}>
                      <span className="mr-1 font-extrabold text-pine">{String(number).padStart(2, "0")}.</span>
                      <Txt v={t.text} on={(v) => setModule(mi, { todos: setAt(m.todos, ti, { ...t, text: v }) })} edit={edit} label="to-do" />
                    </span>
                    {edit ? <Rm on={() => setModule(mi, { todos: dropAt(m.todos, ti) })} label="Remove to-do" /> : <span />}
                  </li>
                );
              })}
            </ul>
            {edit ? <Add on={() => setModule(mi, { todos: [...m.todos, { text: "", done: false }] })}>Add to-do</Add> : null}

            <h4 className="mt-4 text-sm font-extrabold uppercase tracking-wide text-pine">Free &amp; paid resources</h4>
            <ul className="mt-1 grid gap-2 sm:grid-cols-2">
              {m.resources.map((r, ri) => {
                const url = safeUrl(r.url);
                const setRes = (patch: Partial<typeof r>) => setModule(mi, { resources: setAt(m.resources, ri, { ...r, ...patch }) });
                return (
                  <li key={ri} className="rounded-xl bg-snow-muted p-3 text-sm">
                    <div className="flex items-start gap-2">
                      {edit ? (
                        <button type="button" onClick={() => setRes({ type: r.type === "free" ? "paid" : "free" })} className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase", r.type === "free" ? "bg-mint text-pine-deep" : "bg-sun text-pine-deep")}>
                          {r.type} ⇄
                        </button>
                      ) : (
                        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase", r.type === "free" ? "bg-mint text-pine-deep" : "bg-sun text-pine-deep")}>{r.type}</span>
                      )}
                      <div className="min-w-0 flex-1">
                        {edit ? (
                          <div className="space-y-1">
                            <Txt v={r.title} on={(v) => setRes({ title: v })} edit label="Resource name" />
                            <Txt v={r.url} on={(v) => setRes({ url: v })} edit label="Web address" />
                            <Txt v={r.note} on={(v) => setRes({ note: v })} edit label="Note" />
                          </div>
                        ) : (
                          <>
                            {url ? (
                              <a href={url} target="_blank" rel="noreferrer" className="font-bold text-pine underline underline-offset-2 [overflow-wrap:anywhere]">{r.title || url}</a>
                            ) : (
                              <span className="font-bold">{r.title}</span>
                            )}
                            {r.note ? <p className="text-xs text-snow-foreground/75">{r.note}</p> : null}
                          </>
                        )}
                      </div>
                      {edit ? <Rm on={() => setModule(mi, { resources: dropAt(m.resources, ri) })} label="Remove resource" /> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            {edit ? <Add on={() => setModule(mi, { resources: [...m.resources, { title: "", url: "", type: "free", note: "" }] })}>Add resource</Add> : null}
          </section>
        ))}
        {edit ? <Add on={() => set({ ...data, modules: [...data.modules, { title: "", timeframe: "", summary: "", lessons: [], todos: [], resources: [] }] })}>Add module</Add> : null}
      </div>
    </>
  );
}

function PagesView({ kind, title, setTitle, data, set, edit }: ViewProps<PagesData> & { kind: Kind }) {
  const setSection = (i: number, patch: Partial<PagesData["sections"][number]>) => {
    const current = data.sections[i];
    if (current) set({ ...data, sections: setAt(data.sections, i, { ...current, ...patch }) });
  };
  return (
    <>
      <Band kind={kind} title={title} setTitle={setTitle} edit={edit}>
        <p className="mt-2 text-base text-snow/90"><Txt v={data.subtitle} on={(v) => set({ ...data, subtitle: v })} edit={edit} label="Subtitle" /></p>
      </Band>
      <div className="space-y-4 p-4 sm:p-8">
        {data.sections.map((s, i) => (
          <section key={i} data-block className={cn("rounded-2xl p-4 sm:p-5", kind === "notebook" ? "border-l-8 border-pine bg-snow-muted" : "border border-snow-border")}>
            {kind === "notebook" ? <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-pine">Chapter {i + 1}</p> : null}
            <div className="flex items-start gap-3">
              <span className="text-3xl leading-none">{s.emoji}</span>
              <h2 className="min-w-0 flex-1 text-xl font-extrabold text-pine-deep"><Txt v={s.heading} on={(v) => setSection(i, { heading: v })} edit={edit} label="Heading" /></h2>
              {edit ? <Rm on={() => set({ ...data, sections: dropAt(data.sections, i) })} label="Remove section" /> : null}
            </div>
            <div className="mt-2 text-[15px] leading-relaxed">
              {edit ? <Txt v={s.body} on={(v) => setSection(i, { body: v })} edit label="Text" /> : <Md text={s.body} />}
            </div>
            {s.keyPoints.length > 0 || edit ? (
              <div className="mt-3 rounded-xl bg-mint/60 p-3 text-sm text-pine-deep">
                <p className="mb-1 text-xs font-extrabold uppercase tracking-wide">Key points</p>
                <Lines items={s.keyPoints} on={(v) => setSection(i, { keyPoints: v })} edit={edit} label="key point" bullet="✅" />
              </div>
            ) : null}
          </section>
        ))}
        {edit ? <Add on={() => set({ ...data, sections: [...data.sections, { emoji: "✨", heading: "", body: "", keyPoints: [] }] })}>Add section</Add> : null}
      </div>
    </>
  );
}

function MindmapView({ title, setTitle, data, set, edit }: ViewProps<MindmapData>) {
  return (
    <div className="p-5 sm:p-8">
      <p data-block className="text-center text-xs font-extrabold uppercase tracking-[0.2em] text-pine">Greco.AI · Mind map</p>
      <div className="mt-3 flex justify-center">
        <h1 className="max-w-full rounded-full bg-aurora px-6 py-3 text-center text-2xl font-extrabold text-snow shadow-glow">
          <Txt v={title} on={setTitle} edit={edit} label="Central topic" />
        </h1>
      </div>
      <div className="mx-auto h-6 w-1 bg-snow-border" />
      <div className="ml-[calc(50%-2px)] border-l-4 border-snow-border sm:ml-10" />
      <ul className="border-l-4 border-snow-border pl-0 sm:ml-10">
        {data.branches.map((b, i) => {
          const color = BRANCH[i % BRANCH.length] ?? "bg-chart-1";
          const setBranch = (patch: Partial<typeof b>) => set({ branches: setAt(data.branches, i, { ...b, ...patch }) });
          return (
            <li key={i} data-block className="relative py-3 pl-6">
              <span className="absolute left-0 top-8 h-1 w-6 bg-snow-border" />
              <div className="flex items-center gap-2">
                <h2 className={cn("min-w-0 rounded-2xl px-4 py-2 text-base font-extrabold text-snow", color)}>
                  <Txt v={b.label} on={(v) => setBranch({ label: v })} edit={edit} label="Branch" />
                </h2>
                {edit ? <Rm on={() => set({ branches: dropAt(data.branches, i) })} label="Remove branch" /> : null}
              </div>
              <ul className="mt-2 flex flex-wrap gap-2 pl-3">
                {b.children.map((child, ci) => (
                  <li key={ci} className="flex items-center gap-1 rounded-full border-2 border-snow-border bg-snow-muted px-3 py-1 text-sm font-bold">
                    <span className={cn("size-2 shrink-0 rounded-full", color)} />
                    <Txt v={child} on={(v) => setBranch({ children: setAt(b.children, ci, v) })} edit={edit} label="Idea" className="w-36!" />
                    {edit ? <Rm on={() => setBranch({ children: dropAt(b.children, ci) })} label="Remove idea" /> : null}
                  </li>
                ))}
                {edit ? <li><Add on={() => setBranch({ children: [...b.children, ""] })}>Idea</Add></li> : null}
              </ul>
            </li>
          );
        })}
      </ul>
      {edit ? <Add on={() => set({ branches: [...data.branches, { label: "", children: [] }] })}>Add branch</Add> : null}
    </div>
  );
}

function InfographicView({ title, setTitle, data, set, edit }: ViewProps<InfographicData>) {
  const max = Math.max(1, ...data.bars.map((b) => Math.abs(b.value)));
  const pct = Math.min(100, Math.max(0, data.donut.percent));
  const c = 2 * Math.PI * 40;
  const showDonut = pct > 0 && data.donut.label !== "";
  return (
    <>
      <Band kind="infographic" title={title} setTitle={setTitle} edit={edit}>
        <p className="mt-2 text-base text-snow/90"><Txt v={data.subtitle} on={(v) => set({ ...data, subtitle: v })} edit={edit} label="Subtitle" /></p>
      </Band>
      <div className="space-y-5 p-4 sm:p-8">
        <div data-block className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {data.stats.map((s, i) => (
            <div key={i} className="relative rounded-2xl bg-snow-muted p-3 text-center">
              <p className="text-3xl font-extrabold text-pine [overflow-wrap:anywhere]"><Txt v={s.value} on={(v) => set({ ...data, stats: setAt(data.stats, i, { ...s, value: v }) })} edit={edit} label="Number" /></p>
              <p className="text-xs font-bold"><Txt v={s.label} on={(v) => set({ ...data, stats: setAt(data.stats, i, { ...s, label: v }) })} edit={edit} label="Meaning" /></p>
              {edit ? <span className="absolute right-1 top-1"><Rm on={() => set({ ...data, stats: dropAt(data.stats, i) })} label="Remove number" /></span> : null}
            </div>
          ))}
        </div>
        {edit ? <Add on={() => set({ ...data, stats: [...data.stats, { value: "", label: "" }] })}>Add number</Add> : null}
        {data.bars.length > 0 || showDonut ? (
          <div data-block className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            {data.bars.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-snow-border p-4">
                {data.bars.map((b, i) => (
                  <div key={i} className="text-sm">
                    <div className="flex justify-between gap-2 font-bold"><span className="min-w-0 truncate">{b.label}</span><span className="text-pine">{b.value.toLocaleString()}</span></div>
                    <div className="mt-1 h-3 rounded-full bg-snow-muted"><div className={cn("h-3 rounded-full", BRANCH[i % BRANCH.length])} style={{ width: `${Math.max(3, (Math.abs(b.value) / max) * 100)}%` }} /></div>
                  </div>
                ))}
              </div>
            ) : null}
            {showDonut ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-snow-border p-4 text-center">
                <div className="relative size-28">
                  <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" strokeWidth="14" className="stroke-snow-muted" />
                    <circle cx="50" cy="50" r="40" fill="none" strokeWidth="14" className="stroke-pine" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-xl font-extrabold text-pine-deep">{Math.round(pct)}%</span>
                </div>
                <p className="mt-2 max-w-40 text-xs font-bold">{data.donut.label}</p>
              </div>
            ) : null}
          </div>
        ) : null}
        <ol className="relative space-y-4 border-l-4 border-mint pl-6">
          {data.steps.map((s, i) => (
            <li key={i} data-block className="relative">
              <span className="absolute -left-[42px] grid size-8 place-items-center rounded-full bg-pine text-sm font-extrabold text-snow">{i + 1}</span>
              <div className="flex items-start gap-2">
                <h3 className="min-w-0 flex-1 text-lg font-extrabold text-pine-deep">{s.emoji} <Txt v={s.title} on={(v) => set({ ...data, steps: setAt(data.steps, i, { ...s, title: v }) })} edit={edit} label="Step title" /></h3>
                {edit ? <Rm on={() => set({ ...data, steps: dropAt(data.steps, i) })} label="Remove step" /> : null}
              </div>
              <p className="text-sm"><Txt v={s.text} on={(v) => set({ ...data, steps: setAt(data.steps, i, { ...s, text: v }) })} edit={edit} label="Step text" /></p>
            </li>
          ))}
        </ol>
        {edit ? <Add on={() => set({ ...data, steps: [...data.steps, { emoji: "✨", title: "", text: "" }] })}>Add step</Add> : null}
        <p data-block className="rounded-2xl bg-aurora p-4 text-center text-lg font-extrabold text-snow">💡 <Txt v={data.takeaway} on={(v) => set({ ...data, takeaway: v })} edit={edit} label="Takeaway" /></p>
      </div>
    </>
  );
}

function PosterView({ setTitle, data, set, edit }: ViewProps<PosterData>) {
  return (
    <div className="relative flex aspect-[3/4] flex-col items-center justify-center gap-5 overflow-hidden bg-aurora p-7 text-center text-snow sm:p-12">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="absolute rounded-full bg-snow" style={{ left: `${(i * 37 + 9) % 96}%`, top: `${(i * 23 + 5) % 92}%`, width: 3 + (i % 3) * 2, height: 3 + (i % 3) * 2, opacity: 0.35 + (i % 3) * 0.2 }} />
      ))}
      <p className="relative text-xs font-extrabold uppercase tracking-[0.3em] text-primary-glow">Greco.AI</p>
      <p className="relative text-7xl leading-none sm:text-8xl">{data.emoji}</p>
      <h1 className="relative text-4xl font-extrabold leading-[1.05] sm:text-6xl">
        <Txt v={data.headline} on={(v) => { set({ ...data, headline: v }); setTitle(v); }} edit={edit} label="Headline" />
      </h1>
      <p className="relative text-lg font-bold text-primary-glow sm:text-2xl"><Txt v={data.tagline} on={(v) => set({ ...data, tagline: v })} edit={edit} label="Tagline" /></p>
      <div className="relative w-full max-w-md rounded-3xl bg-snow/15 p-4 text-left text-base font-bold">
        <Lines items={data.bullets} on={(v) => set({ ...data, bullets: v })} edit={edit} label="point" bullet="⭐" />
      </div>
      <p className="relative text-sm text-snow/85"><Txt v={data.footer} on={(v) => set({ ...data, footer: v })} edit={edit} label="Footer" /></p>
    </div>
  );
}

function PresentationView({ title, setTitle, data, set, edit }: ViewProps<PresentationData>) {
  const setSlide = (i: number, patch: Partial<PresentationData["slides"][number]>) => {
    const current = data.slides[i];
    if (current) set({ ...data, slides: setAt(data.slides, i, { ...current, ...patch }) });
  };
  return (
    <div className="space-y-4 p-4 sm:p-6">
      <section data-block className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-aurora p-6 text-center text-snow">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary-glow">Greco.AI · Presentation</p>
        <h1 className="mt-2 text-2xl font-extrabold leading-tight sm:text-4xl"><Txt v={title} on={setTitle} edit={edit} label="Title" /></h1>
        <p className="mt-2 text-sm text-snow/90 sm:text-lg"><Txt v={data.subtitle} on={(v) => set({ ...data, subtitle: v })} edit={edit} label="Subtitle" /></p>
      </section>
      {data.slides.map((s, i) => (
        <section key={i} data-block>
          <div className="flex aspect-video flex-col overflow-hidden rounded-2xl border-2 border-snow-border bg-snow-muted">
            <div className="flex items-center gap-2 bg-pine px-4 py-2.5 text-snow">
              <span className="text-xl">{s.emoji}</span>
              <h2 className="min-w-0 flex-1 text-base font-extrabold sm:text-xl"><Txt v={s.title} on={(v) => setSlide(i, { title: v })} edit={edit} label="Slide title" /></h2>
              {edit ? <Rm on={() => set({ ...data, slides: dropAt(data.slides, i) })} label="Remove slide" /> : null}
            </div>
            <div className="flex-1 px-4 py-3 text-sm font-semibold sm:text-lg">
              <Lines items={s.bullets} on={(v) => setSlide(i, { bullets: v })} edit={edit} label="bullet" bullet="🟢" />
            </div>
            <p className="px-4 pb-2 text-right text-[11px] font-bold text-pine">{i + 2} · Greco.AI</p>
          </div>
          {s.notes || edit ? <p className="mt-1 px-2 text-xs italic text-snow-foreground/70">🗣 <Txt v={s.notes} on={(v) => setSlide(i, { notes: v })} edit={edit} label="Speaker notes" /></p> : null}
        </section>
      ))}
      {edit ? <Add on={() => set({ ...data, slides: [...data.slides, { emoji: "✨", title: "", bullets: [], notes: "" }] })}>Add slide</Add> : null}
    </div>
  );
}

/** Draws any creation, and lets its maker edit it in place. */
export function CreationBody(props: {
  kind: Kind;
  title: string;
  setTitle: (v: string) => void;
  data: unknown;
  set: (d: unknown) => void;
  edit: boolean;
  canTick: boolean;
  onTick: (module: number, todo: number) => void;
}) {
  const { kind, data, onTick, canTick, ...rest } = props;
  switch (kind) {
    case "course":
      return <CourseView {...rest} data={readData(courseSchema, data)} onTick={onTick} canTick={canTick} />;
    case "notes":
    case "notebook":
    case "report":
      return <PagesView {...rest} kind={kind} data={readData(pagesSchema, data)} />;
    case "mindmap":
      return <MindmapView {...rest} data={readData(mindmapSchema, data)} />;
    case "infographic":
      return <InfographicView {...rest} data={readData(infographicSchema, data)} />;
    case "poster":
      return <PosterView {...rest} data={readData(posterSchema, data)} />;
    case "presentation":
      return <PresentationView {...rest} data={readData(presentationSchema, data)} />;
  }
}
