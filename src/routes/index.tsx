import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Chat } from "@/components/greco/Chat";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ c: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Greco.AI — your cute robot study buddy" },
      { name: "description", content: "Talk to Greco, the chubby little robot that answers out loud and makes courses, notes, notebooks, mind maps and posters for you." },
      { property: "og:title", content: "Greco.AI — your cute robot study buddy" },
      { property: "og:description", content: "Talk to Greco, the chubby little robot that answers out loud and makes courses, notes, notebooks, mind maps and posters for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { c } = Route.useSearch();
  return <Chat conversationId={c} />;
}
