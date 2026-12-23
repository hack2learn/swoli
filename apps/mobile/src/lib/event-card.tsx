import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { localized, type SoberEvent } from "@swoli/resources";
import { useApp } from "./app";
import { directionsUrl } from "./directions";
import { PinMap } from "./pin-map";
import { Card } from "./ui";

export function EventCard({ event }: { event: SoberEvent }) {
  const { locale, messages, colors } = useApp();
  const l = messages.events;
  const { place, online } = event;

  const link = (label: string, url: string) => (
    <Pressable
      accessibilityRole="link"
      onPress={() => Linking.openURL(url)}
      style={[styles.link, { backgroundColor: colors.green }]}
    >
      <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <Card title={localized(event.name, locale)} meta={event.organization}>
      <Text
        style={[
          styles.label,
          {
            backgroundColor: colors["amber-bg"],
            color: colors["amber-text"],
            borderColor: colors["amber-text"],
          },
        ]}
      >
        {l.label} · {l[event.kind]}
      </Text>
      <Text style={{ color: colors.ink, fontWeight: "700" }}>
        {localized(event.when, locale)}
      </Text>
      <Text style={{ color: colors.ink }}>
        {localized(event.summary, locale)}
      </Text>
      {event.cost ? (
        <Text style={{ color: colors.ink }}>
          {l.cost}: {localized(event.cost, locale)}
        </Text>
      ) : null}
      {place ? (
        <Text style={{ color: colors.muted }}>
          {place.name} · {place.address}
        </Text>
      ) : null}
      {place ? (
        <PinMap
          height={220}
          pins={[
            {
              id: event.slug,
              lat: place.lat,
              lng: place.lng,
              title: place.name,
              description: place.address,
            },
          ]}
          onOpen={() => Linking.openURL(directionsUrl(place.lat, place.lng))}
        />
      ) : null}
      {online ? (
        <Text selectable style={{ color: colors.ink }}>
          {l.meetingId}: {online.meetingId}
          {online.passcode ? ` · ${l.passcode}: ${online.passcode}` : ""}
        </Text>
      ) : null}
      {place
        ? link(messages.finder.directions, directionsUrl(place.lat, place.lng))
        : null}
      {online ? link(l.joinOnline, online.url) : null}
      {link(l.website, event.url)}
    </Card>
  );
}

const styles = StyleSheet.create({
  label: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 13,
    fontWeight: "700",
    overflow: "hidden",
  },
  link: { borderRadius: 10, padding: 14, alignItems: "center" },
});
