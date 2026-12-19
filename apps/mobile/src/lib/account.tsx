import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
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
  favorites: Set<number>;
  ready: boolean;
  /** Returns an error code, or null on success. Recovery codes come back for sign-up. */
  signIn: (username: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    username: string,
    password: string,
  ) => Promise<{ error?: string; recoveryCodes?: string[] }>;
  signOut: () => Promise<void>;
  toggleFavorite: (id: number) => Promise<void>;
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
  const [favorites, setFavorites] = useState<Set<number>>(new Set());
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const me = await call("/api/v1/auth/me");
    const name =
      (me.data.user as { username?: string } | null)?.username ?? null;
    if (!me.ok || !name) {
      token = null;
      setUser(null);
      setFavorites(new Set());
      return;
    }
    setUser(name);
    const fav = await call("/api/v1/favorites");
    setFavorites(new Set((fav.data.ids as number[] | undefined) ?? []));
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
    ready,
    signIn: (u, p) => finish("/api/v1/auth/login", u, p),
    signUp: async (u, p) => {
      try {
        const c = await call("/api/v1/auth/challenge");
        const altcha = c.ok
          ? await solveCaptcha(c.data as unknown as Challenge)
          : null;
        if (!altcha) return { error: "captcha" };
        return finish("/api/v1/auth/signup", u, p, { altcha });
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
        const r = await call(`/api/v1/meetings/${id}/favorite`, {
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
