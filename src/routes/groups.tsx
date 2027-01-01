import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIdentity } from "@/components/greco/identity";
import { joinedRooms, rememberRoom } from "@/components/greco/rooms";
import { createConversationFn, getRoomFn, listRoomsFn } from "@/lib/greco.functions";

export const Route = createFileRoute("/groups")({
  head: () => ({
    meta: [
      { title: "Group sessions — Greco.AI" },
      { name: "description", content: "Start a group session with Greco and invite friends with a code." },
      { property: "og:title", content: "Group sessions — Greco.AI" },
      { property: "og:description", content: "Start a group session with Greco and invite friends with a code." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GroupsPage,
});

function GroupsPage() {
  const { token } = useIdentity();
  const navigate = useNavigate();
  const create = useServerFn(createConversationFn);
  const findRoom = useServerFn(getRoomFn);
  const list = useServerFn(listRoomsFn);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<string[]>([]);
  useEffect(() => setCodes(joinedRooms()), []);
  const rooms = useQuery({
    queryKey: ["greco", "rooms", token, codes],
    queryFn: () => list({ data: { token, codes } }),
  });

  const start = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const room = await create({ data: { token, title: title.trim(), group: true } });
      if (room.roomCode) rememberRoom(room.roomCode);
      await navigate({ to: "/", search: { c: room.id } });
    } catch {
      toast.error("Greco couldn't start the group. Please try again.");
      setBusy(false);
    }
  };
  const join = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const room = await findRoom({ data: { code: code.trim() } });
      if (!room?.roomCode) {
        toast.error("No group has that code. Check it and try again.");
        setBusy(false);
        return;
      }
      rememberRoom(room.roomCode);
      await navigate({ to: "/", search: { c: room.id } });
    } catch {
      toast.error("Greco couldn't open that group. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-3 py-4">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Group sessions</h1>
        <p className="mt-1 text-muted-foreground">Chat with Greco together. Share the code and friends can join.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <form onSubmit={start} className="glass flex flex-col gap-3 rounded-3xl p-4">
            <h2 className="text-xl font-bold">Start a group</h2>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Group name (optional)" aria-label="Group name" className="h-11 rounded-full px-4" />
            <Button type="submit" disabled={busy} className="h-11 rounded-full font-bold shadow-glow">Start group</Button>
          </form>
          <form onSubmit={join} className="glass flex flex-col gap-3 rounded-3xl p-4">
            <h2 className="text-xl font-bold">Join with a code</h2>
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} placeholder="Code, e.g. ABC234" aria-label="Group code" className="h-11 rounded-full px-4 tracking-widest" />
            <Button type="submit" disabled={busy || !code.trim()} variant="secondary" className="h-11 rounded-full font-bold">Join group</Button>
          </form>
        </div>
        <h2 className="mt-6 text-xl font-bold">Your groups</h2>
        {rooms.isPending ? (
          <p className="mt-2 text-muted-foreground">Loading your groups…</p>
        ) : !rooms.data || rooms.data.length === 0 ? (
          <p className="mt-2 text-muted-foreground">No groups yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {rooms.data.map((r) => (
              <li key={r.id}>
                <Link to="/" search={{ c: r.id }} className="glass grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-4 py-3">
                  <span className="truncate font-bold">{r.title}</span>
                  <span className="text-sm font-bold tracking-widest text-primary">{r.roomCode}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
