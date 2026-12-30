import { createFileRoute } from "@tanstack/react-router";
import { Robot } from "@/components/greco/Robot";
import { useIdentity } from "@/components/greco/identity";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Greco.AI — your cute robot study buddy" },
      { name: "description", content: "Meet Greco, the chubby little robot that makes courses, notes, notebooks, mind maps and posters for you." },
      { property: "og:title", content: "Greco.AI — your cute robot study buddy" },
      { property: "og:description", content: "Meet Greco, the chubby little robot that makes courses, notes, notebooks, mind maps and posters for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { name } = useIdentity();
  return (
    <div className="flex h-full flex-col items-center justify-center overflow-y-auto px-5 py-8 text-center">
      <Robot className="h-48 w-52" />
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight">
        Hi {name}<span className="text-primary">!</span>
      </h1>
      <p className="glass mt-4 max-w-sm rounded-3xl px-5 py-3 text-base text-muted-foreground shadow-soft">
        I'm still getting ready. Soon you can talk to me here and I'll make courses, notes and more.
      </p>
    </div>
  );
}
