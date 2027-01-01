import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Mic, Send, Square, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { streamChat } from "@/lib/chat-stream";
import { KIND_EMOJI, KIND_LABEL, type ChatMessage, type CreationSummary } from "@/lib/greco-types";
import { createConversationFn, getConversationFn, getMessagesFn } from "@/lib/greco.functions";
import { cn } from "@/lib/utils";
import { useIdentity } from "./identity";
import { Md } from "./Md";
import { Robot, type RobotMood } from "./Robot";
import { primeSpeech, speak, stopSpeaking, useSpeechInput, useVoiceSettings } from "./voice";

type Pending = { user: ChatMessage; reply: string; status: string; creations: CreationSummary[] };

const IDEAS = [
  "Hi Greco!",
  "Create a 1 year course to learn coding",
  "Make notes about the solar system",
  "Make a poster about saving water",
];

function CreationCards({ creations }: { creations: CreationSummary[] }) {
  if (creations.length === 0) return null;
  return (
    <div className="mt-2 flex flex-col gap-2">
      {creations.map((c) => (
        <Link
          key={c.id}
          to="/library/$id"
          params={{ id: c.id }}
          className="flex items-center gap-3 rounded-2xl bg-snow px-3 py-2 text-snow-foreground shadow-soft transition-transform hover:scale-[1.01]"
        >
          <span className="text-2xl" aria-hidden>{KIND_EMOJI[c.kind]}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-extrabold uppercase tracking-wide text-pine">{KIND_LABEL[c.kind]}</span>
            <span className="block truncate font-bold">{c.title}</span>
          </span>
          <span className="shrink-0 rounded-full bg-pine px-3 py-1 text-xs font-bold text-snow">Open</span>
        </Link>
      ))}
    </div>
  );
}

/** The chat with Greco: type or talk, and Greco answers in text and out loud. */
export function Chat({ conversationId }: { conversationId: string | undefined }) {
  const { token, name } = useIdentity();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getMessages = useServerFn(getMessagesFn);
  const getConversation = useServerFn(getConversationFn);
  const createConversation = useServerFn(createConversationFn);
  const [voice, setVoice] = useVoiceSettings();
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [talking, setTalking] = useState(false);
  const busy = useRef(false);
  const run = useRef(0);
  const started = useRef<string | undefined>(undefined);
  const bottom = useRef<HTMLDivElement>(null);

  const conversation = useQuery({
    queryKey: ["greco", "conversation", conversationId, token],
    queryFn: () => getConversation({ data: { token, id: conversationId ?? "" } }),
    enabled: !!conversationId,
  });
  const roomCode = conversation.data?.roomCode ?? null;
  const messages = useQuery({
    queryKey: ["greco", "messages", conversationId, token],
    queryFn: () => getMessages({ data: { token, conversationId: conversationId ?? "" } }),
    enabled: !!conversationId,
    refetchInterval: roomCode && !pending ? 4000 : false,
  });

  // Opening another chat drops whatever the previous one was still doing.
  useEffect(() => {
    if (started.current === conversationId) return;
    started.current = conversationId;
    run.current++;
    busy.current = false;
    setPending(null);
    stopSpeaking();
    setTalking(false);
  }, [conversationId]);
  useEffect(() => stopSpeaking, []);

  const sayAloud = (text: string) => {
    const ok = speak(text, voiceRef.current.voice, () => setTalking(true), () => setTalking(false));
    if (!ok) toast.error("This browser can't read aloud.");
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy.current) return;
    busy.current = true;
    stopSpeaking();
    primeSpeech();
    setDraft("");
    const mine = ++run.current;
    const user: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      authorName: name,
      content: text,
      creations: [],
      createdAt: new Date().toISOString(),
    };
    setPending({ user, reply: "", status: "Greco is thinking…", creations: [] });
    let reply = "";
    try {
      let id = conversationId;
      if (!id) {
        const created = await createConversation({ data: { token, title: "", group: false } });
        id = created.id;
        started.current = id;
        await navigate({ to: "/", search: { c: id }, replace: true });
      }
      await streamChat({ token, name, conversationId: id, messageId: user.id, text }, (ev) => {
        if (run.current !== mine) return;
        if (ev.t === "status") setPending((p) => p && { ...p, status: ev.label });
        else if (ev.t === "delta") {
          reply += ev.text;
          const soFar = reply;
          setPending((p) => p && { ...p, reply: soFar, status: "" });
        } else if (ev.t === "creation")
          setPending((p) => p && { ...p, creations: [...p.creations.filter((c) => c.id !== ev.creation.id), ev.creation] });
        else if (ev.t === "error") toast.error(ev.message);
      });
      await qc.invalidateQueries({ queryKey: ["greco", "messages", id] });
      void qc.invalidateQueries({ queryKey: ["greco", "conversations"] });
      void qc.invalidateQueries({ queryKey: ["greco", "creations"] });
    } catch {
      toast.error("Greco couldn't be reached. Please try again.");
    }
    if (run.current !== mine) return;
    busy.current = false;
    setPending(null);
    if (voiceRef.current.speak && reply.trim()) sayAloud(reply);
  };

  const mic = useSpeechInput(
    (said) => void send(said),
    (message) => toast.error(message),
  );

  const saved = messages.data ?? [];
  const list = pending && !saved.some((m) => m.id === pending.user.id) ? [...saved, pending.user] : saved;
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [list.length, pending?.reply, pending?.status]);

  const mood: RobotMood = mic.listening ? "listening" : pending ? "thinking" : talking ? "talking" : "idle";
  const empty = list.length === 0 && !pending && !messages.isLoading;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  if (conversationId && conversation.isSuccess && !conversation.data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center">
        <Robot className="h-32 w-36" />
        <p className="text-lg font-bold">Greco couldn't find this chat.</p>
        <Link to="/" className="rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground shadow-glow">
          Start a new chat
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col px-3 pb-3">
      <div className="flex shrink-0 items-center justify-center gap-3 py-2">
        <Robot mood={mood} className={cn("shrink-0 transition-all", empty ? "h-36 w-40 sm:h-44 sm:w-48" : "h-20 w-24")} />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          {roomCode ? (
            <p className="glass rounded-full px-3 py-1 text-xs font-bold">
              Group code: <span className="tracking-widest text-primary">{roomCode}</span>
            </p>
          ) : null}
          <div className="glass flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              aria-pressed={voice.speak}
              aria-label="Read replies aloud"
              onClick={() => {
                if (voice.speak) {
                  stopSpeaking();
                  setTalking(false);
                }
                setVoice({ speak: !voice.speak });
              }}
              className={cn("grid size-8 place-items-center rounded-full", voice.speak ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
            >
              {voice.speak ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>
            {(["girl", "boy"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={voice.voice === kind}
                onClick={() => setVoice({ voice: kind })}
                className={cn("h-8 rounded-full px-3 text-xs font-bold", voice.voice === kind ? "bg-secondary text-foreground" : "text-muted-foreground")}
              >
                {kind === "girl" ? "Girl voice" : "Boy voice"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite">
        {empty ? (
          <div className="flex flex-col items-center px-2 pt-2 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight">
              Hi {name}<span className="text-primary">!</span>
            </h1>
            <p className="mt-1 max-w-sm text-muted-foreground">
              Tap the microphone and say hi, or type to me. I'll answer out loud.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {IDEAS.map((idea) => (
                <button key={idea} type="button" onClick={() => void send(idea)} className="glass rounded-full px-4 py-2 text-sm font-bold hover:bg-secondary">
                  {idea}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3 py-2">
            {list.map((m) => {
              const own = m.role === "user" && m.authorName === name;
              return (
                <li key={m.id} className={cn("flex max-w-[88%] flex-col", own ? "items-end self-end" : "items-start self-start")}>
                  {roomCode && !own ? <span className="mb-0.5 px-2 text-xs font-bold text-muted-foreground">{m.authorName}</span> : null}
                  {m.role === "user" ? (
                    <p className={cn("whitespace-pre-wrap rounded-3xl px-4 py-2 wrap-anywhere", own ? "rounded-br-md bg-primary text-primary-foreground" : "glass rounded-bl-md")}>
                      {m.content}
                    </p>
                  ) : (
                    <div className="glass rounded-3xl rounded-bl-md px-4 py-2.5">
                      {m.content ? <Md text={m.content} /> : null}
                      <CreationCards creations={m.creations} />
                      {m.content ? (
                        <button type="button" onClick={() => { primeSpeech(); sayAloud(m.content); }} className="mt-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-bold hover:bg-accent">
                          <Volume2 className="size-3.5" aria-hidden /> Listen
                        </button>
                      ) : null}
                    </div>
                  )}
                </li>
              );
            })}
            {pending ? (
              <li className="glass max-w-[88%] self-start rounded-3xl rounded-bl-md px-4 py-2.5">
                {pending.reply ? <Md text={pending.reply} /> : null}
                <CreationCards creations={pending.creations} />
                {pending.status || !pending.reply ? (
                  <p className="animate-pulse text-sm font-bold text-primary">{pending.status || "Greco is thinking…"}</p>
                ) : null}
              </li>
            ) : null}
          </ul>
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={submit} className="glass mt-2 flex shrink-0 items-center gap-2 rounded-full p-1.5 shadow-soft">
        <button
          type="button"
          aria-label={mic.listening ? "Stop listening" : "Talk to Greco"}
          onClick={() => {
            if (mic.listening) return mic.stop();
            mic.start();
            primeSpeech();
          }}
          className={cn("grid size-12 shrink-0 place-items-center rounded-full shadow-glow transition-colors", mic.listening ? "animate-pulse bg-blush text-pine-deep" : "bg-primary text-primary-foreground")}
        >
          {mic.listening ? <Square className="size-5" /> : <Mic className="size-6" />}
        </button>
        <Input
          value={mic.listening ? mic.heard : draft}
          readOnly={mic.listening}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={mic.listening ? "Listening…" : "Ask Greco anything…"}
          aria-label="Message for Greco"
          maxLength={4000}
          className="h-11 min-w-0 flex-1 rounded-full border-0 bg-transparent px-2 text-base shadow-none focus-visible:ring-0"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!draft.trim() || !!pending || mic.listening}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-foreground disabled:opacity-40"
        >
          <Send className="size-5" />
        </button>
      </form>
    </div>
  );
}
