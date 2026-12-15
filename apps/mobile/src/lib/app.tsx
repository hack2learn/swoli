import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { getLocales } from "expo-localization";
import { getMessages, isLocale, type Locale } from "@swoli/i18n";
import { effectiveTokens } from "@swoli/theme";
import { BUNDLED, loadStored, refresh, type Content } from "./content";

interface AppState {
  content: Content;
  locale: Locale;
  messages: ReturnType<typeof getMessages>;
  colors: Record<string, string>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(BUNDLED);
  const dark = useColorScheme() === "dark";
  const code = getLocales()[0]?.languageCode;
  const locale: Locale = isLocale(code) ? code : "en";

  useEffect(() => {
    let live = true;
    loadStored()
      .then((stored) => {
        if (live) setContent(stored);
        return refresh(stored);
      })
      .then((next) => live && setContent(next));
    return () => {
      live = false;
    };
  }, []);

  return (
    <Ctx.Provider
      value={{
        content,
        locale,
        messages: getMessages(locale),
        colors: effectiveTokens(dark, false),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const state = useContext(Ctx);
  if (!state) throw new Error("useApp outside AppProvider");
  return state;
}
