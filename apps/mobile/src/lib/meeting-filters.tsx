import { useEffect, useState } from "react";
import { Overlay } from "./ui";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useApp } from "./app";
import { useDragToClose } from "./drag-sheet";
import { useTabBarInset } from "./tab-bar";
import { BlurView } from "expo-blur";
import { formatDistance } from "./location";
import { dayNames } from "./meetings";

export const RADII = [5, 10, 25, 50, 100, 200];
export const TIMES = ["morning", "afternoon", "evening", "overnight"] as const;
export const FORMAT_GROUPS = [
  {
    key: "groupWho",
    formats: [
      "open",
      "closed",
      "women",
      "men",
      "lgbtq",
      "youth",
      "seniors",
      "bipoc",
      "professionals",
      "dual_diagnosis",
      "beginners",
      "children_welcome",
    ],
  },
  {
    key: "groupWelcome",
    formats: ["lgbtq_friendly", "lgbtq_likely", "secular", "secular_friendly"],
  },
  {
    key: "groupFormat",
    formats: [
      "speaker",
      "discussion",
      "step_study",
      "topic",
      "literature",
      "traditions",
      "meditation",
      "candlelight",
    ],
  },
  {
    key: "groupAccess",
    formats: [
      "wheelchair",
      "non_smoking",
      "fragrance_free",
      "deaf",
      "blind",
      "outdoor",
    ],
  },
] as const;

export interface MeetingFilters {
  audience: "recovery" | "family";
  radius: number;
  venue: "any" | "in_person" | "online";
  lang: string;
  when: string | null;
  days: number[];
  formats: string[];
}

export const DEFAULT_FILTERS: MeetingFilters = {
  audience: "recovery",
  radius: 25,
  venue: "any",
  lang: "",
  when: null,
  days: [],
  formats: [],
};

export function activeFilterCount(f: MeetingFilters): number {
  return (
    (f.audience !== "recovery" ? 1 : 0) +
    (f.radius !== 25 ? 1 : 0) +
    (f.venue !== "any" ? 1 : 0) +
    (f.lang ? 1 : 0) +
    (f.when ? 1 : 0) +
    (f.days.length ? 1 : 0) +
    f.formats.length
  );
}

export function languageName(code: string, locale: string): string {
  try {
    return (
      new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code
    );
  } catch {
    return code;
  }
}

interface Props {
  visible: boolean;
  value: MeetingFilters;
  languages: string[];
  onClose: () => void;
  onApply: (f: MeetingFilters) => void;
}

export function FilterSheet({
  visible,
  value,
  languages,
  onClose,
  onApply,
}: Props) {
  const { messages, locale, colors, dark } = useApp();
  const barInset = useTabBarInset();
  useEffect(() => {
    if (!visible) return;
    setDraft(value);
    drag.show();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const f = messages.finder as unknown as Record<string, unknown> & {
    formats: Record<string, string>;
  };
  const s = (k: string) => String(f[k] ?? k);
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState<string | null>(null);
  const set = (patch: Partial<MeetingFilters>) =>
    setDraft({ ...draft, ...patch });
  const es = locale === "es";
  const drag = useDragToClose(onClose);

  const chip = (label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[
        styles.chip,
        {
          borderColor: on ? colors.green : colors.line,
          backgroundColor: on ? colors["tint-green"] : colors.card,
        },
      ]}
    >
      <Text
        style={{
          color: on ? colors["green-text"] : colors.ink,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );

  const section = (
    key: string,
    title: string,
    summary: string,
    children: React.ReactNode,
  ) => {
    const isOpen = open === key;
    return (
      <View key={key} style={[styles.section, { borderColor: colors.line }]}>
        <Pressable
          onPress={() => setOpen(isOpen ? null : key)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          style={styles.sectionHead}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: colors.ink, fontWeight: "700", fontSize: 16 }}
            >
              {title}
            </Text>
            <Text style={{ color: colors.muted }} numberOfLines={1}>
              {summary}
            </Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: 18 }}>
            {isOpen ? "⌃" : "⌄"}
          </Text>
        </Pressable>
        {isOpen && <View style={styles.chips}>{children}</View>}
      </View>
    );
  };

  const days = dayNames(locale);
  const times: Record<string, string> = {
    morning: s("morning"),
    afternoon: s("afternoon"),
    evening: s("evening"),
    overnight: s("overnight"),
  };
  const venues = {
    any: s("venueAny"),
    in_person: s("venueInPerson"),
    online: s("venueOnline"),
  };
  const langLabel = (v: string) =>
    v === ""
      ? s("languageAny")
      : v === "mine"
        ? s("languageMine")
        : languageName(v, locale);

  return (
    <Overlay>
      {visible && (
        <View style={StyleSheet.absoluteFill}>
          <Pressable
            style={styles.backdrop}
            onPress={() => drag.dismiss()}
            accessibilityLabel={es ? "Cerrar" : "Close"}
          />
          <View style={styles.clip}>
            <Animated.View
              style={[
                styles.sheet,
                {
                  backgroundColor: dark
                    ? "rgba(28,42,74,0.72)"
                    : "rgba(255,255,255,0.72)",
                  borderColor: dark
                    ? "rgba(255,255,255,0.14)"
                    : "rgba(13,47,107,0.12)",
                  paddingBottom: 12 + barInset,
                },
                drag.style,
              ]}
            >
              <BlurView
                intensity={50}
                tint={dark ? "dark" : "light"}
                style={StyleSheet.absoluteFill}
              />
              <View
                {...drag.handlers}
                style={{ paddingTop: 8, paddingBottom: 4 }}
                hitSlop={{ top: 16 }}
              >
                <View style={styles.handle} />
                <Text
                  style={{
                    color: colors.ink,
                    fontSize: 20,
                    fontWeight: "800",
                    marginBottom: 8,
                  }}
                >
                  {es ? "Filtros" : "Filters"}
                </Text>
              </View>
              <ScrollView
                style={{ flexShrink: 1 }}
                contentContainerStyle={{ gap: 8, paddingBottom: 12 }}
              >
                {section(
                  "for",
                  s("forLabel"),
                  draft.audience === "family"
                    ? s("forFamily")
                    : s("forRecovery"),
                  [
                    chip(s("forRecovery"), draft.audience === "recovery", () =>
                      set({ audience: "recovery" }),
                    ),
                    chip(s("forFamily"), draft.audience === "family", () =>
                      set({ audience: "family" }),
                    ),
                  ],
                )}
                {section(
                  "r",
                  s("distanceLabel"),
                  formatDistance(draft.radius, locale),
                  RADII.map((r) =>
                    chip(formatDistance(r, locale), draft.radius === r, () =>
                      set({ radius: r }),
                    ),
                  ),
                )}
                {section(
                  "venue",
                  s("venueLabel"),
                  venues[draft.venue],
                  (Object.keys(venues) as (keyof typeof venues)[]).map((v) =>
                    chip(venues[v], draft.venue === v, () => set({ venue: v })),
                  ),
                )}
                {section(
                  "lang",
                  s("languageFilter"),
                  langLabel(draft.lang),
                  ["", "mine", ...languages].map((v) =>
                    chip(langLabel(v), draft.lang === v, () =>
                      set({ lang: v }),
                    ),
                  ),
                )}
                {section(
                  "when",
                  s("timeLabel"),
                  draft.when ? times[draft.when] : s("anyTime"),
                  [
                    chip(s("anyTime"), draft.when == null, () =>
                      set({ when: null }),
                    ),
                    ...TIMES.map((w) =>
                      chip(times[w], draft.when === w, () =>
                        set({ when: draft.when === w ? null : w }),
                      ),
                    ),
                  ],
                )}
                {section(
                  "days",
                  s("daysLabel"),
                  draft.days.length
                    ? draft.days.map((d) => days[d].slice(0, 3)).join(", ")
                    : es
                      ? "Todos los días"
                      : "Every day",
                  days.map((d, i) =>
                    chip(d.slice(0, 3), draft.days.includes(i), () =>
                      set({
                        days: draft.days.includes(i)
                          ? draft.days.filter((x) => x !== i)
                          : [...draft.days, i].sort(),
                      }),
                    ),
                  ),
                )}
                {FORMAT_GROUPS.map((g) => {
                  const picked = g.formats.filter((x) =>
                    draft.formats.includes(x),
                  );
                  return section(
                    g.key,
                    s(g.key),
                    picked.length
                      ? picked.map((x) => f.formats[x] ?? x).join(", ")
                      : es
                        ? "Cualquiera"
                        : "Any",
                    g.formats.map((x) =>
                      chip(f.formats[x] ?? x, draft.formats.includes(x), () =>
                        set({
                          formats: draft.formats.includes(x)
                            ? draft.formats.filter((y) => y !== x)
                            : [...draft.formats, x],
                        }),
                      ),
                    ),
                  );
                })}
              </ScrollView>
              <View style={styles.actions}>
                <Pressable
                  onPress={() => setDraft(DEFAULT_FILTERS)}
                  accessibilityRole="button"
                  style={[
                    styles.action,
                    {
                      borderWidth: 1,
                      borderColor: colors.line,
                      backgroundColor: colors.card,
                    },
                  ]}
                >
                  <Text style={{ color: colors.ink, fontWeight: "700" }}>
                    {es ? "Borrar todo" : "Clear all"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => drag.dismiss(() => onApply(draft))}
                  accessibilityRole="button"
                  style={[
                    styles.action,
                    { flex: 2, backgroundColor: colors.green },
                  ]}
                >
                  <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
                    {es ? "Ver resultados" : "Show results"}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          </View>
        </View>
      )}
    </Overlay>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  clip: {
    maxHeight: "85%",
    flexShrink: 1,
    overflow: "hidden",
    marginHorizontal: 12,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheet: {
    flexShrink: 1,
    overflow: "hidden",
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#9aa3b2",
    marginBottom: 10,
  },
  section: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
  actions: { flexDirection: "row", gap: 8, paddingTop: 8 },
  action: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
});
