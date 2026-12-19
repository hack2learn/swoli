import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { getMessages, isLocale, type Locale } from "@swoli/i18n";
import { effectiveTokens } from "@swoli/theme";
import { BUNDLED, loadStored, refresh, type Content } from "./content";

interface AppState {
  content: Content;
  locale: Locale;
  messages: ReturnType<typeof getMessages>;
  colors: Record<string, string>;
  /** Chosen topic slug, or null for all. Kept on this device only. */
  topic: string | null;
  setTopic: (topic: string | null) => void;
  dark: boolean;
  /** True once saved content and settings have been restored. */
  ready: boolean;
  /** Selected sub-tab per tab, e.g. { learn: "coping" }. */
  segments: Record<string, string>;
  setSegment: (tab: string, segment: string) => void;
}

const TOPIC_KEY = "swoli-topic";

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(BUNDLED);
  const [topic, setTopicState] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [segments, setSegments] = useState<Record<string, string>>({});
  const setSegment = (tab: string, segment: string) =>
    setSegments((prev) => ({ ...prev, [tab]: segment }));
  const setTopic = (next: string | null) => {
    setTopicState(next);
    if (next) AsyncStorage.setItem(TOPIC_KEY, next).catch(() => {});
    else AsyncStorage.removeItem(TOPIC_KEY).catch(() => {});
  };
  const dark = useColorScheme() === "dark";
  const code = getLocales()[0]?.languageCode;
  const locale: Locale = isLocale(code) ? code : "en";

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(TOPIC_KEY)
      .then((saved) => live && saved && setTopicState(saved))
      .catch(() => {});
    loadStored()
      .then((stored) => {
        if (live) {
          setContent(stored);
          setReady(true);
        }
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
        colors: {
          ...effectiveTokens(dark, false),
          // The app uses a plain light gray or deep blue page instead of the site's photo.
          bg: dark ? "#0b1322" : "#eef0f2",
        },
        topic,
        setTopic,
        dark,
        ready,
        segments,
        setSegment,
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
