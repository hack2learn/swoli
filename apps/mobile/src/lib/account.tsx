import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import { soberDays } from "@swoli/i18n/sober";
import * as SecureStore from "expo-secure-store";
import type { Challenge } from "altcha-lib";
import { solveCaptcha } from "./captcha";
import { API_ORIGIN } from "./origin";

const KEY = "swoli-session";

let token: string | null = null;

export function authHeaders(): Record<string, string> {
  return token ? { authorization: `Bearer ${token}` } : {};
}

interface AccountState {
  user: string | null;
  /** Hearted meeting ids and event slugs. */
  favorites: Set<number | string>;
  ready: boolean;
  /** Returns an error code, or null on success. Recovery codes come back for sign-up. */
  signIn: (username: string, password: string) => Promise<{ error?: string }>;
  soberDate: string | null;
  setSoberDate: (date: string | null) => Promise<{ error?: string }>;
  signUp: (
    username: string,
    password: string,
    soberDate: string | null,
  ) => Promise<{ error?: string; recoveryCodes?: string[] }>;
  signOut: () => Promise<void>;
  toggleFavorite: (id: number | string) => Promise<void>;
}

const Ctx = createContext<AccountState | null>(null);

/** JSON request to the app's API with the session's Bearer token. */
export async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(`${API_ORIGIN}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-client": "mobile",
      ...authHeaders(),
    },
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, data };
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Set<number | string>>(new Set());
  const [soberDate, setSoberDateState] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const me = await call("/api/v1/auth/me");
    const account = me.data.user as {
      username?: string;
      soberDate?: string | null;
    } | null;
    const name = account?.username ?? null;
    if (!me.ok || !name) {
      token = null;
      setUser(null);
      setFavorites(new Set());
      setSoberDateState(null);
      return;
    }
    setUser(name);
    setSoberDateState(account?.soberDate ?? null);
    const fav = await call("/api/v1/favorites");
    setFavorites(
      new Set([
        ...((fav.data.ids as number[] | undefined) ?? []),
        ...((fav.data.events as string[] | undefined) ?? []),
      ]),
    );
  }, []);

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then(async (saved) => {
        if (saved) {
          token = saved;
          await load();
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [load]);

  const finish = async (
    path: string,
    username: string,
    password: string,
    extra: Record<string, unknown> = {},
  ) => {
    try {
      const r = await call(path, {
        method: "POST",
        body: JSON.stringify({ username, password, ...extra }),
      });
      if (!r.ok || typeof r.data.token !== "string")
        return { error: String(r.data.error ?? "generic") };
      token = r.data.token;
      await SecureStore.setItemAsync(KEY, token);
      await load();
      return { recoveryCodes: r.data.recoveryCodes as string[] | undefined };
    } catch {
      return { error: "generic" };
    }
  };

  const value: AccountState = {
    user,
    favorites,
    soberDate,
    ready,
    setSoberDate: async (date) => {
      try {
        const r = await call("/api/v1/auth/account", {
          method: "PATCH",
          body: JSON.stringify({ soberDate: date }),
        });
        if (!r.ok) return { error: String(r.data.error ?? "generic") };
        setSoberDateState(date);
        return {};
      } catch {
        return { error: "generic" };
      }
    },
    signIn: (u, p) => finish("/api/v1/auth/login", u, p),
    signUp: async (u, p, date) => {
      try {
        const c = await call("/api/v1/auth/challenge");
        const altcha = c.ok
          ? await solveCaptcha(c.data as unknown as Challenge)
          : null;
        if (!altcha) return { error: "captcha" };
        return finish("/api/v1/auth/signup", u, p, {
          altcha,
          ...(date ? { soberDate: date } : {}),
        });
      } catch {
        return { error: "generic" };
      }
    },
    signOut: async () => {
      await call("/api/v1/auth/logout", { method: "POST" }).catch(() => {});
      token = null;
      await SecureStore.deleteItemAsync(KEY).catch(() => {});
      setUser(null);
      setFavorites(new Set());
      setSoberDateState(null);
    },
    toggleFavorite: async (id) => {
      const on = !favorites.has(id);
      const apply = (v: boolean) =>
        setFavorites((prev) => {
          const next = new Set(prev);
          if (v) next.add(id);
          else next.delete(id);
          return next;
        });
      apply(on);
      try {
        const kind = typeof id === "string" ? "events" : "meetings";
        const path = `/api/v1/${kind}/${encodeURIComponent(id)}/favorite`;
        const r = await call(path, {
          method: "POST",
          body: JSON.stringify({ on }),
        });
        if (!r.ok) apply(!on);
      } catch {
        apply(!on);
      }
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): AccountState {
  const s = useContext(Ctx);
  if (!s) throw new Error("useAccount outside AccountProvider");
  return s;
}

/** Days sober, or null without a date. Recounts when the app comes back, for example after midnight. */
export function useSoberDays(): number | null {
  const { soberDate } = useAccount();
  const [, setResumes] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setResumes((n) => n + 1);
    });
    return () => sub.remove();
  }, []);
  return soberDate ? soberDays(soberDate) : null;
}
