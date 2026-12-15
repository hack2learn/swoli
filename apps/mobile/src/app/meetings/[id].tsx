import { useEffect, useState } from "react";
import { Linking, Platform, Pressable, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";
import { fetchMeeting, whenLabel, whereLabel, type Meeting } from "../../lib/meetings";

export default function MeetingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { locale, colors } = useApp();
  const es = locale === "es";
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchMeeting(id).then(setMeeting, () => setFailed(true));
  }, [id]);

  const back = (
    <Pressable accessibilityRole="link" onPress={() => router.back()}>
      <Text style={{ color: colors.blue, fontWeight: "700" }}>← {es ? "Volver" : "Back"}</Text>
    </Pressable>
  );
  const action = (label: string, url: string) => (
    <Pressable
      key={label}
      accessibilityRole="link"
      onPress={() => Linking.openURL(url)}
      style={{ backgroundColor: colors.green, borderRadius: 10, padding: 14, alignItems: "center" }}
    >
      <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );

  if (!meeting)
    return (
      <Screen title="">
        {back}
        <Text style={{ color: colors.muted }}>
          {failed ? (es ? "No se pudo cargar la reunión." : "Couldn't load this meeting.") : "…"}
        </Text>
      </Screen>
    );

  const where = whereLabel(meeting);
  const hasPin = meeting.latitude != null && meeting.longitude != null;
  const maps = hasPin
    ? Platform.OS === "ios"
      ? `http://maps.apple.com/?daddr=${meeting.latitude},${meeting.longitude}`
      : `geo:0,0?q=${meeting.latitude},${meeting.longitude}`
    : null;

  return (
    <Screen title={meeting.name}>
      {back}
      <Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}>
        {meeting.name}
      </Text>
      <Card
        title={whenLabel(meeting, locale)}
        meta={[meeting.fellowshipName, meeting.timezone].filter(Boolean).join(" · ")}
        body={where || undefined}
      />
      {meeting.notes ? <Card title={es ? "Notas" : "Notes"} body={meeting.notes} /> : null}
      {maps && where ? action(es ? "Cómo llegar" : "Directions", maps) : null}
      {meeting.onlineUrl ? action(es ? "Unirse en línea" : "Join online", meeting.onlineUrl) : null}
      {meeting.onlinePhone
        ? action(es ? "Llamar" : "Call", `tel:${meeting.onlinePhone.replace(/[^\d+,]/g, "")}`)
        : null}
    </Screen>
  );
}
