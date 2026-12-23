import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { localized, type SoberEvent } from "@swoli/resources";
import type { Pin } from "./pin-map";
import { useApp } from "./app";
import { directionsUrl } from "./directions";
import { PinMap } from "./pin-map";
import { Card } from "./ui";

/** Diamond map pins for the events that have a place. */
export function eventPins(
  events: readonly SoberEvent[],
  locale: string,
): Pin[] {
  return events.flatMap((e) =>
    e.place
      ? [
          {
            id: `event-${e.slug}`,
            lat: e.place.lat,
            lng: e.place.lng,
            title: localized(e.name, locale),
            description: localized(e.when, locale),
            event: true,
          },
        ]
      : [],
  );
}

/** Opens the source page of the event whose pin was tapped; false when the pin is not an event. */
export function openEventPin(
  id: string,
  events: readonly SoberEvent[],
): boolean {
  const event = events.find((e) => `event-${e.slug}` === id);
  if (event) void Linking.openURL(event.url);
  return Boolean(event);
}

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
        {l.label} · {l.kinds[event.kind]}
      </Text>
      {event.topic ? (
        <Text style={{ color: colors.muted }}>
          {(messages.addictions as Record<string, string>)[event.topic]}
        </Text>
      ) : null}
      <Text style={{ color: colors.ink, fontWeight: "700" }}>
        {localized(event.when, locale)}
      </Text>
      {event.summary ? (
        <Text style={{ color: colors.ink }}>
          {localized(event.summary, locale)}
        </Text>
      ) : null}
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
              event: true,
            },
          ]}
          onOpen={() => Linking.openURL(directionsUrl(place.lat, place.lng))}
        />
      ) : null}
      {!place && (online || event.isOnline) ? (
        <Text style={{ color: colors.muted }}>{messages.finder.online}</Text>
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
