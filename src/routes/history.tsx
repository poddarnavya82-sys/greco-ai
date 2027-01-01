import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useIdentity } from "@/components/greco/identity";
import { deleteConversationFn, listConversationsFn } from "@/lib/greco.functions";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Chat history — Greco.AI" },
      { name: "description", content: "Your earlier chats with Greco, ready to open again." },
      { property: "og:title", content: "Chat history — Greco.AI" },
      { property: "og:description", content: "Your earlier chats with Greco, ready to open again." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { token } = useIdentity();
  const qc = useQueryClient();
  const list = useServerFn(listConversationsFn);
  const remove = useServerFn(deleteConversationFn);
  const chats = useQuery({ queryKey: ["greco", "conversations", token], queryFn: () => list({ data: { token } }) });
  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { token, id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["greco", "conversations"] }),
    onError: () => toast.error("Greco couldn't delete that chat."),
  });
  return (
    <div className="h-full overflow-y-auto px-3 py-4">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">Chat history</h1>
          <Link to="/" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-glow">
            <Plus className="size-4" aria-hidden /> New chat
          </Link>
        </div>
        {chats.isPending ? (
          <p className="mt-6 text-muted-foreground">Loading your chats…</p>
        ) : chats.isError ? (
          <p className="mt-6 text-muted-foreground">Greco couldn't load your chats. Please try again.</p>
        ) : chats.data.length === 0 ? (
          <p className="glass mt-6 rounded-3xl px-5 py-4 text-muted-foreground">No chats yet. Say hi to Greco to start one!</p>
        ) : (
          <ul className="mt-5 flex flex-col gap-2">
            {chats.data.map((c) => (
              <li key={c.id} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl py-1 pl-4 pr-2">
                <Link to="/" search={{ c: c.id }} className="min-w-0 py-2">
                  <span className="block truncate font-bold">{c.title}</span>
                  <span className="block text-xs text-muted-foreground">{new Date(c.updatedAt).toLocaleString()}</span>
                </Link>
                <button
                  type="button"
                  aria-label={`Delete chat ${c.title}`}
                  onClick={() => {
                    if (window.confirm("Delete this chat?")) del.mutate(c.id);
                  }}
                  className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-destructive/30 hover:text-foreground"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
