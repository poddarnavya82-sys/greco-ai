import { Link } from "@tanstack/react-router";
import { History, LibraryBig, MessageCircle, Users } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIdentity } from "./identity";
import { Robot } from "./Robot";
import { Scene } from "./Scene";

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, name } = useIdentity();
  return (
    <div className="relative flex h-dvh flex-col text-foreground">
      <Scene />
      {ready && !name ? (
        <Welcome />
      ) : (
        <>
          <header className="shrink-0 px-3 pt-3">
            <div className="glass mx-auto flex max-w-4xl items-center rounded-full px-3 py-1.5 shadow-soft">
              <Link to="/" className="flex min-w-0 items-center gap-2">
                <span className="h-9 w-10 shrink-0">
                  <Robot className="pointer-events-none h-full w-full" />
                </span>
                <span className="truncate font-display text-lg sm:text-xl font-extrabold tracking-tight">
                  Greco<span className="text-primary">.AI</span>
                </span>
              </Link>
              <nav aria-label="Main" className="ml-auto flex shrink-0 items-center gap-0.5">
                {NAV.map(({ to, label, Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    aria-label={label}
                    activeOptions={{ exact: to === "/" }}
                    activeProps={{ className: "bg-primary text-primary-foreground" }}
                    inactiveProps={{ className: "hover:bg-secondary" }}
                    className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-bold transition-colors"
                  >
                    <Icon className="size-5" aria-hidden />
                    <span className="hidden sm:inline">{label}</span>
                  </Link>
                ))}
              </nav>
            </div>
          </header>
          <main className="min-h-0 flex-1">{ready ? children : null}</main>
        </>
      )}
    </div>
  );
}

const NAV = [
  { to: "/", label: "Chat", Icon: MessageCircle },
  { to: "/library", label: "Library", Icon: LibraryBig },
  { to: "/history", label: "History", Icon: History },
  { to: "/groups", label: "Groups", Icon: Users },
] as const;

function Welcome() {
  const { setName } = useIdentity();
  const [value, setValue] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) setName(value);
  };
  return (
    <div className="flex h-full flex-col items-center justify-center overflow-y-auto px-5 py-8 text-center">
      <Robot mood="listening" className="h-44 w-48" />
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
        Hi, I'm Greco<span className="text-primary">!</span>
      </h1>
      <p className="mt-2 max-w-sm text-base text-muted-foreground">
        Your chubby little robot friend. What should I call you?
      </p>
      <form onSubmit={submit} className="glass mt-6 flex w-full max-w-sm gap-2 rounded-full p-2 shadow-soft">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Your name"
          aria-label="Your name"
          maxLength={40}
          className="h-11 rounded-full border-0 bg-transparent px-4 text-base shadow-none focus-visible:ring-0"
        />
        <Button type="submit" disabled={!value.trim()} className="h-11 shrink-0 rounded-full px-5 font-bold shadow-glow">
          Let's go
        </Button>
      </form>
    </div>
  );
}
