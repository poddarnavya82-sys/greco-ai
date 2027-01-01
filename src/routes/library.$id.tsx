import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Download, Pencil, Save, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Certificate } from "@/components/greco/Certificate";
import { CreationBody } from "@/components/greco/CreationBody";
import { downloadDoc, downloadPdf, downloadPng, downloadPptx } from "@/components/greco/downloads";
import { useIdentity } from "@/components/greco/identity";
import { fileSlug } from "@/lib/greco-export";
import { courseProgress, courseSchema, readData, type Creation } from "@/lib/greco-types";
import { deleteCreationFn, getCreationFn, updateCreationFn } from "@/lib/greco.functions";

export const Route = createFileRoute("/library/$id")({
  head: () => ({
    meta: [
      { title: "Creation — Greco.AI" },
      { name: "description", content: "Open, edit and download something Greco made." },
      { property: "og:title", content: "Creation — Greco.AI" },
      { property: "og:description", content: "Open, edit and download something Greco made." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CreationPage,
});

function CreationPage() {
  const { id } = Route.useParams();
  const { token } = useIdentity();
  const get = useServerFn(getCreationFn);
  const creation = useQuery({
    queryKey: ["greco", "creation", id, token],
    queryFn: () => get({ data: { token, id } }),
  });
  return (
    <div className="h-full overflow-y-auto px-3 py-4">
      <div className="mx-auto max-w-3xl">
        <Link to="/library" className="inline-flex items-center gap-1 text-sm font-bold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Library
        </Link>
        {creation.isPending ? (
          <p className="mt-6 text-muted-foreground">Opening your creation…</p>
        ) : !creation.data ? (
          <p className="glass mt-6 rounded-3xl px-5 py-4">Greco couldn't find this creation.</p>
        ) : (
          <Editor key={creation.data.id} creation={creation.data} />
        )}
      </div>
    </div>
  );
}

function Editor({ creation }: { creation: Creation }) {
  const { token, name } = useIdentity();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const update = useServerFn(updateCreationFn);
  const remove = useServerFn(deleteCreationFn);
  const [saved, setSaved] = useState<{ title: string; data: unknown }>({ title: creation.title, data: creation.data });
  const [title, setTitle] = useState(creation.title);
  const [data, setData] = useState<unknown>(creation.data);
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const certificate = useRef<HTMLDivElement>(null);
  const { kind, id } = creation;
  const file = fileSlug(title);
  const earned = kind === "course" && courseProgress(readData(courseSchema, data)).complete;

  const store = async (nextTitle: string, nextData: unknown): Promise<boolean> => {
    try {
      const res = await update({ data: { token, id, title: nextTitle, data: nextData as Record<string, unknown> } });
      if (!res.ok) throw new Error("not saved");
      setSaved({ title: nextTitle, data: nextData });
      void qc.invalidateQueries({ queryKey: ["greco", "creations"] });
      void qc.invalidateQueries({ queryKey: ["greco", "creation", id] });
      return true;
    } catch {
      toast.error("Greco couldn't save that. Please try again.");
      return false;
    }
  };
  const save = async () => {
    setBusy(true);
    if (await store(title, data)) {
      setEdit(false);
      toast.success("Saved!");
    }
    setBusy(false);
  };
  const tick = (module: number, todo: number) => {
    const course = readData(courseSchema, data);
    const next = {
      ...course,
      modules: course.modules.map((m, i) =>
        i === module ? { ...m, todos: m.todos.map((t, j) => (j === todo ? { ...t, done: !t.done } : t)) } : m,
      ),
    };
    const before = data;
    setData(next);
    void store(title, next).then((ok) => {
      if (!ok) setData(before);
    });
  };
  const download = async (job: () => Promise<void> | void) => {
    setBusy(true);
    try {
      await job();
    } catch {
      toast.error("Greco couldn't make that file. Please try again.");
    }
    setBusy(false);
  };
  const node = () => {
    if (!paper.current) throw new Error("nothing to download");
    return paper.current;
  };
  const onePage = kind === "poster" || kind === "mindmap" || kind === "infographic";

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {creation.editable && !edit ? (
          <Button onClick={() => setEdit(true)} variant="secondary" className="rounded-full font-bold">
            <Pencil className="size-4" aria-hidden /> Edit
          </Button>
        ) : null}
        {edit ? (
          <>
            <Button onClick={() => void save()} disabled={busy} className="rounded-full font-bold shadow-glow">
              <Save className="size-4" aria-hidden /> Save
            </Button>
            <Button
              onClick={() => {
                setTitle(saved.title);
                setData(saved.data);
                setEdit(false);
              }}
              variant="secondary"
              className="rounded-full font-bold"
            >
              <X className="size-4" aria-hidden /> Cancel
            </Button>
          </>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button disabled={busy} className="rounded-full font-bold shadow-glow">
                <Download className="size-4" aria-hidden /> Download
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => void download(() => downloadPdf(node(), file, onePage))}>PDF</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void download(() => downloadPng(node(), file))}>Picture</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void download(() => downloadDoc(kind, title, data, file))}>Word</DropdownMenuItem>
              {kind === "presentation" ? (
                <DropdownMenuItem onSelect={() => void download(() => downloadPptx(title, data, file))}>PowerPoint</DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {creation.editable && !edit ? (
          <Button
            onClick={() => {
              if (!window.confirm("Delete this creation?")) return;
              void remove({ data: { token, id } })
                .then(async () => {
                  await qc.invalidateQueries({ queryKey: ["greco", "creations"] });
                  await navigate({ to: "/library" });
                })
                .catch(() => toast.error("Greco couldn't delete that. Please try again."));
            }}
            variant="ghost"
            className="ml-auto rounded-full font-bold"
          >
            <Trash2 className="size-4" aria-hidden /> Delete
          </Button>
        ) : null}
      </div>

      <div ref={paper} className="mt-3 overflow-hidden rounded-3xl bg-snow text-snow-foreground shadow-soft">
        <CreationBody kind={kind} title={title} setTitle={setTitle} data={data} set={setData} edit={edit} canTick={creation.editable && !edit} onTick={tick} />
      </div>

      {earned ? (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold">You earned a certificate! 🎉</h2>
            <Button
              disabled={busy}
              onClick={() =>
                void download(() => {
                  if (!certificate.current) throw new Error("no certificate");
                  return downloadPdf(certificate.current, `${file}-certificate`, true);
                })
              }
              className="rounded-full font-bold shadow-glow"
            >
              <Download className="size-4" aria-hidden /> Download certificate
            </Button>
          </div>
          <div className="mt-3 overflow-hidden rounded-3xl shadow-soft">
            <Certificate ref={certificate} name={name} course={title} date={new Date().toLocaleDateString()} />
          </div>
        </section>
      ) : null}
    </>
  );
}
