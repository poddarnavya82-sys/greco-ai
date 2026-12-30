import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type Identity = { token: string; name: string };
type IdentityContext = {
  /** False until the browser's saved identity has been read. */
  ready: boolean;
  token: string;
  name: string;
  setName: (name: string) => void;
};

const KEY = "greco.identity";
const Ctx = createContext<IdentityContext | null>(null);

function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// No logins: each browser keeps a private key and the name the visitor gave.
export function IdentityProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [identity, setIdentity] = useState<Identity>({ token: "", name: "" });

  useEffect(() => {
    let saved: Identity | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && "token" in parsed && typeof parsed.token === "string") {
        saved = {
          token: parsed.token,
          name: "name" in parsed && typeof parsed.name === "string" ? parsed.name : "",
        };
      }
    } catch {
      /* start fresh */
    }
    const next = saved ?? { token: newToken(), name: "" };
    if (!saved) localStorage.setItem(KEY, JSON.stringify(next));
    setIdentity(next);
    setReady(true);
  }, []);

  const setName = useCallback((name: string) => {
    setIdentity((prev) => {
      const next = { ...prev, name: name.trim().slice(0, 40) };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ ready, token: identity.token, name: identity.name, setName }),
    [ready, identity, setName],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useIdentity(): IdentityContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useIdentity must be used inside IdentityProvider");
  return ctx;
}
