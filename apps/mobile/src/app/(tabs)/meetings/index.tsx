import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Card, Screen } from "../../../lib/ui";
import { useApp } from "../../../lib/app";
import { TopicBanner } from "../../../lib/topic-picker";
import { useSegment } from "../../../lib/tab-bar";
import { currentPosition, formatDistance } from "../../../lib/location";
import {
  dayNames,
  searchMeetings,
  whenLabel,
  whereLabel,
  type Meeting,
  type SearchBody,
} from "../../../lib/meetings";

const TIMES = ["morning", "afternoon", "evening", "overnight"] as const;
const VENUES = ["any", "in_person", "online", "hybrid"] as const;
const RADII = [5, 10, 25, 50, 100, 200];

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
    times: { morning: "Morning", afternoon: "Afternoon", evening: "Evening", overnight: "Night" },
    venues: { any: "Any", in_person: "In person", online: "Online", hybrid: "Hybrid" },
    more: "Load more",
    privacy: "Your location is rounded and never stored.",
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
    times: { morning: "Mañana", afternoon: "Tarde", evening: "Noche", overnight: "Madrugada" },
    venues: { any: "Cualquiera", in_person: "Presencial", online: "En línea", hybrid: "Híbrida" },
    more: "Ver más",
    privacy: "Tu ubicación se redondea y nunca se guarda.",
  },
};

export default function Meetings() {
  const { locale, topic, colors } = useApp();
  const t = locale === "es" ? T.es : T.en;
  const [q, setQ] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [when, setWhen] = useState<string | null>(null);
  const [venue, setVenue] = useState<string>("any");
  const [radius, setRadius] = useState(25);
  const [results, setResults] = useState<Meeting[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(next: Partial<SearchBody> = {}, append = false) {
    const body: SearchBody = {
      ui: locale,
      topic,
      r: radius,
      venue,
      ...(day != null && { day: [day] }),
      ...(when && { when }),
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
  useEffect(() => {
    if (seg !== "near") return;
    setSegment("meetings", "search");
    void nearMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seg]);

  async function nearMe() {
    setStatus(t.locating);
    const pos = await currentPosition();
    if (!pos) {
      setStatus(t.failed);
      return;
    }
    const c = { lat: Math.round(pos.lat * 100) / 100, lng: Math.round(pos.lng * 100) / 100 };
    setCoords(c);
    setQ("");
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
        { borderColor: on ? colors.green : colors.line, backgroundColor: on ? colors["tint-green"] : colors.card },
      ]}
    >
      <Text style={{ color: on ? colors["green-text"] : colors.ink, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );

  const row = (title: string, children: React.ReactNode) => (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.muted, fontWeight: "700" }}>{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );

  return (
    <Screen title={locale === "es" ? "Reuniones" : "Meetings"}>
      <TopicBanner />
      <View style={styles.searchRow}>
        <TextInput
          value={q}
          onChangeText={(v) => {
            setQ(v);
            setCoords(null);
          }}
          onSubmitEditing={() => run({ q, lat: undefined, lng: undefined })}
          placeholder={t.placeholder}
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={[styles.input, { borderColor: colors.line, backgroundColor: colors.card, color: colors.ink }]}
        />
        <Pressable
          onPress={() => run({ q, lat: undefined, lng: undefined })}
          style={[styles.button, { backgroundColor: colors.green }]}
          accessibilityRole="button"
        >
          <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>{t.search}</Text>
        </Pressable>
      </View>
      <Pressable
        onPress={nearMe}
        style={[styles.button, { borderColor: colors.line, borderWidth: 1, backgroundColor: colors.card }]}
        accessibilityRole="button"
      >
        <Text style={{ color: colors.ink, fontWeight: "700" }}>📍 {t.near}</Text>
      </Pressable>
      <Text style={{ color: colors.muted, fontSize: 13 }}>{t.privacy}</Text>

      {row(t.day, [
        chip(t.any, day == null, () => setDay(null)),
        ...dayNames(locale).map((d, i) => chip(d.slice(0, 3), day === i, () => setDay(day === i ? null : i))),
      ])}
      {row(t.time, [
        chip(t.any, when == null, () => setWhen(null)),
        ...TIMES.map((w) => chip(t.times[w], when === w, () => setWhen(when === w ? null : w))),
      ])}
      {row(t.venue, VENUES.map((v) => chip(t.venues[v], venue === v, () => setVenue(v))))}
      {row(t.radius, RADII.map((r) => chip(formatDistance(r, locale), radius === r, () => setRadius(r))))}

      {status ? <Text style={{ color: colors.muted }}>{status}</Text> : null}
      {busy && <Text style={{ color: colors.muted }}>…</Text>}
      {results && <Text style={{ color: colors.ink, fontWeight: "700" }}>{t.count(total)}</Text>}
      {results && results.length === 0 && <Card title={t.none} />}
      {results?.map((m) => (
        <Card
          key={m.id}
          title={m.name}
          meta={[whenLabel(m, locale), m.fellowshipName].filter(Boolean).join(" · ")}
          body={[
            whereLabel(m) || (m.onlineUrl ? t.venues.online : ""),
            m.distanceKm != null ? formatDistance(m.distanceKm, locale) : "",
          ]
            .filter(Boolean)
            .join(" · ")}
          onPress={() => router.push(`/meetings/${m.id}`)}
        />
      ))}
      {results && results.length < total && !busy &&
        chip(t.more, false, () => run({ page: page + 1 }, true))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: "row", gap: 8 },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  button: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, minHeight: 36 },
});
