import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useIdentity } from "@/components/greco/identity";
import { KIND_EMOJI, KIND_LABEL } from "@/lib/greco-types";
import { listCreationsFn } from "@/lib/greco.functions";

export const Route = createFileRoute("/library/")({
  head: () => ({
    meta: [
      { title: "Your library — Greco.AI" },
      { name: "description", content: "Every course, notebook, poster and mind map Greco made for you." },
      { property: "og:title", content: "Your library — Greco.AI" },
      { property: "og:description", content: "Every course, notebook, poster and mind map Greco made for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { token } = useIdentity();
  const list = useServerFn(listCreationsFn);
  const creations = useQuery({ queryKey: ["greco", "creations", token], queryFn: () => list({ data: { token } }) });
  return (
    <div className="h-full overflow-y-auto px-3 py-4">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Your library</h1>
        <p className="mt-1 text-muted-foreground">Everything Greco made for you. Open one to edit or download it.</p>
        {creations.isPending ? (
          <p className="mt-6 text-muted-foreground">Loading your creations…</p>
        ) : creations.isError ? (
          <p className="mt-6 text-muted-foreground">Greco couldn't load your library. Please try again.</p>
        ) : creations.data.length === 0 ? (
          <div className="glass mt-6 rounded-3xl px-5 py-4">
            <p className="text-muted-foreground">Nothing here yet. Ask Greco to create a course, notes or a poster!</p>
            <Link to="/" className="mt-3 inline-block rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-glow">Talk to Greco</Link>
          </div>
        ) : (
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {creations.data.map((c) => (
              <li key={c.id}>
                <Link to="/library/$id" params={{ id: c.id }} className="flex h-full items-center gap-3 rounded-3xl bg-snow p-4 text-snow-foreground shadow-soft transition-transform hover:-translate-y-0.5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint text-2xl" aria-hidden>{KIND_EMOJI[c.kind]}</span>
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold uppercase tracking-wide text-pine">{KIND_LABEL[c.kind]}</span>
                    <span className="line-clamp-2 font-bold leading-snug">{c.title}</span>
                    <span className="block text-xs opacity-70">{new Date(c.updatedAt).toLocaleDateString()}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
