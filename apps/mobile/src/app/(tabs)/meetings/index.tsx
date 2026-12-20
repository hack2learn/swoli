import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Heart } from "../../../lib/heart";
import { Card, Screen } from "../../../lib/ui";
import { useApp } from "../../../lib/app";
import { glassFill, Glass, useAccessibility } from "../../../lib/glass";
import { TopicBanner } from "../../../lib/topic-picker";
import { useSegment } from "../../../lib/tab-bar";
import { currentPosition, formatDistance } from "../../../lib/location";
import { PinMap } from "../../../lib/pin-map";
import {
  DEFAULT_FILTERS,
  FilterSheet,
  activeFilterCount,
  type MeetingFilters,
} from "../../../lib/meeting-filters";
import {
  fetchLanguages,
  nowForSearch,
  searchMeetings,
  whenLabel,
  whereLabel,
  type Meeting,
  type SearchBody,
} from "../../../lib/meetings";

const T = {
  en: {
    placeholder: "City, address or ZIP code",
    search: "Search",
    near: "Near me",
    locating: "Finding your location…",
    failed: "Couldn't search right now. Try again.",
    none: "No meetings found. Try a wider radius or fewer filters.",
    count: (n: number) => `${n} meetings`,
    day: "Day",
    time: "Time",
    venue: "Format",
    radius: "Distance",
    any: "Any",
    times: {
      morning: "Morning",
      afternoon: "Afternoon",
      evening: "Evening",
      overnight: "Night",
    },
    venues: {
      any: "Any",
      in_person: "In person",
      online: "Online",
      hybrid: "Hybrid",
    },
    more: "Load more",
    privacy: "Your location is rounded and never stored.",
    order: "Nearest first, starting with today",
    list: "List",
    map: "Map",
    filters: (n: number) => (n ? `Filters (${n})` : "Filters"),
    world: "World map of all meetings",
  },
  es: {
    placeholder: "Ciudad, dirección o código postal",
    search: "Buscar",
    near: "Cerca de mí",
    locating: "Buscando tu ubicación…",
    failed: "No se pudo buscar ahora. Inténtalo de nuevo.",
    none: "No hay reuniones. Prueba con más distancia o menos filtros.",
    count: (n: number) => `${n} reuniones`,
    day: "Día",
    time: "Hora",
    venue: "Formato",
    radius: "Distancia",
    any: "Cualquiera",
    times: {
      morning: "Mañana",
      afternoon: "Tarde",
      evening: "Noche",
      overnight: "Madrugada",
    },
    venues: {
      any: "Cualquiera",
      in_person: "Presencial",
      online: "En línea",
      hybrid: "Híbrida",
    },
    more: "Ver más",
    privacy: "Tu ubicación se redondea y nunca se guarda.",
    order: "Más cercanas primero, empezando por hoy",
    list: "Lista",
    map: "Mapa",
    filters: (n: number) => (n ? `Filtros (${n})` : "Filtros"),
    world: "Mapa mundial de reuniones",
  },
};

export default function Meetings() {
  const { locale, topic, colors, dark } = useApp();
  const { solid } = useAccessibility();
  const t = locale === "es" ? T.es : T.en;
  const [q, setQ] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [filters, setFilters] = useState<MeetingFilters>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState(false);
  const [languages, setLanguages] = useState<string[]>([]);
  const [view, setView] = useState<"list" | "map">("list");
  const [results, setResults] = useState<Meeting[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchLanguages().then(setLanguages, () => setLanguages([]));
  }, []);

  async function run(
    next: Partial<SearchBody> = {},
    append = false,
    f = filters,
  ) {
    const body: SearchBody = {
      ui: locale,
      topic,
      r: f.radius,
      venue: f.venue,
      now: nowForSearch(),
      ...(f.audience === "family" && { for: "family" }),
      ...(f.lang && { lang: f.lang }),
      ...(f.days.length && { day: f.days }),
      ...(f.formats.length && { fmt: f.formats }),
      ...(f.when && { when: f.when }),
      ...(coords ? { lat: coords.lat, lng: coords.lng } : { q }),
      page: 0,
      ...next,
    };
    if (body.lat == null && !body.q) return;
    setBusy(true);
    setStatus("");
    try {
      const r = await searchMeetings(body);
      setResults(append && results ? [...results, ...r.meetings] : r.meetings);
      setTotal(r.total);
      setPage(body.page ?? 0);
      if (r.place) setStatus(r.place);
    } catch {
      setStatus(t.failed);
    } finally {
      setBusy(false);
    }
  }

  const seg = useSegment("meetings");
  const { setSegment } = useApp();
  const lastSeg = useRef("search");
  useEffect(() => {
    if (seg === "filters") {
      setSheet(true);
      return;
    }
    if (seg === "near" && lastSeg.current !== "near" && !coords) void nearMe();
    lastSeg.current = seg;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seg]);

  async function nearMe() {
    setStatus(t.locating);
    const pos = await currentPosition();
    if (!pos) {
      setStatus(t.failed);
      setSegment("meetings", "search");
      return;
    }
    const c = {
      lat: Math.round(pos.lat * 100) / 100,
      lng: Math.round(pos.lng * 100) / 100,
    };
    setCoords(c);
    setQ("");
    setSegment("meetings", "near");
    run({ lat: c.lat, lng: c.lng, q: undefined });
  }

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
          backgroundColor: on ? colors["tint-green"] : glassFill(dark),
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

  return (
    <Screen title={locale === "es" ? "Reuniones" : "Meetings"}>
      <TopicBanner />
      <Glass dark={dark} solid={solid} style={{ gap: 10 }}>
        <View style={styles.searchRow}>
          <TextInput
            value={q}
            onChangeText={(v) => {
              setQ(v);
              setCoords(null);
              if (seg === "near") setSegment("meetings", "search");
            }}
            onSubmitEditing={() => run({ q, lat: undefined, lng: undefined })}
            placeholder={t.placeholder}
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            style={[
              styles.input,
              {
                borderColor: colors.line,
                backgroundColor: glassFill(dark),
                color: colors.ink,
              },
            ]}
          />
          <Pressable
            onPress={() => run({ q, lat: undefined, lng: undefined })}
            style={[styles.button, { backgroundColor: colors.green }]}
            accessibilityRole="button"
          >
            <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
              {t.search}
            </Text>
          </Pressable>
        </View>
        <Pressable
          onPress={nearMe}
          style={[
            styles.button,
            {
              borderColor: colors.green,
              borderWidth: 1.5,
              backgroundColor: colors.green,
            },
          ]}
          accessibilityRole="button"
        >
          <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
            📍 {t.near}
          </Text>
        </Pressable>
        <Text style={{ color: colors.muted, fontSize: 13 }}>{t.privacy}</Text>

        <Pressable
          onPress={() => setSegment("meetings", "filters")}
          style={[
            styles.button,
            {
              borderColor: colors.line,
              borderWidth: 1,
              backgroundColor: glassFill(dark),
            },
          ]}
          accessibilityRole="button"
        >
          <Text style={{ color: colors.ink, fontWeight: "700" }}>
            ⚙︎ {t.filters(activeFilterCount(filters))}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/meetings/map")}
          style={[
            styles.button,
            {
              borderColor: colors.line,
              borderWidth: 1,
              backgroundColor: glassFill(dark),
            },
          ]}
          accessibilityRole="button"
        >
          <Text style={{ color: colors.ink, fontWeight: "700" }}>
            🌍 {t.world}
          </Text>
        </Pressable>
        <FilterSheet
          visible={sheet}
          value={filters}
          languages={languages}
          onClose={() => {
            setSheet(false);
            setSegment("meetings", lastSeg.current);
          }}
          onApply={(f) => {
            setFilters(f);
            setSheet(false);
            setSegment("meetings", lastSeg.current);
            void run({}, false, f);
          }}
        />

        {status ? <Text style={{ color: colors.muted }}>{status}</Text> : null}
        {busy && <Text style={{ color: colors.muted }}>…</Text>}
        {results && (
          <View style={styles.countRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontWeight: "700" }}>
                {t.count(total)}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                {t.order}
              </Text>
            </View>
            {results.length > 0 && (
              <View style={styles.chips}>
                {chip(t.list, view === "list", () => setView("list"))}
                {chip(t.map, view === "map", () => setView("map"))}
              </View>
            )}
          </View>
        )}
        {results && results.length === 0 && <Card title={t.none} />}
      </Glass>
      {view === "map" && results && (
        <PinMap
          minSpan={0.2}
          pins={results
            .filter(
              (m) =>
                m.latitude != null &&
                m.longitude != null &&
                m.venue !== "online",
            )
            .map((m) => ({
              id: String(m.id),
              lat: m.latitude as number,
              lng: m.longitude as number,
              title: m.name,
              description: whenLabel(m, locale),
            }))}
          onOpen={(id) => router.push(`/meetings/${id}`)}
        />
      )}
      {view === "list" &&
        results?.map((m) => (
          <Card
            key={m.id}
            title={m.name}
            meta={[whenLabel(m, locale), m.fellowshipName]
              .filter(Boolean)
              .join(" · ")}
            body={[
              whereLabel(m) ||
                (m.onlineUrl ? (locale === "es" ? "En línea" : "Online") : ""),
              m.distanceKm != null ? formatDistance(m.distanceKm, locale) : "",
            ]
              .filter(Boolean)
              .join(" · ")}
            trailing={<Heart id={m.id} />}
            onPress={() => router.push(`/meetings/${m.id}`)}
          />
        ))}
      {results &&
        results.length < total &&
        !busy &&
        chip(t.more, false, () => run({ page: page + 1 }, true))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  button: {
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  countRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
});
