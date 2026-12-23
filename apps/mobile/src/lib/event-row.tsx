import { useState } from "react";
import { Linking, Pressable, Text } from "react-native";
import { router } from "expo-router";
import { localized } from "@swoli/resources";
import { useApp } from "./app";
import { directionsUrl } from "./directions";
import { EventBadge } from "./event-card";
import { Heart } from "./heart";
import { formatDistance } from "./location";
import type { FoundEvent } from "./meetings";
import { Card } from "./ui";

/** An event in a list of meetings, looking like a meeting card. */
export function EventRow({ event }: { event: FoundEvent }) {
  const { locale, messages, colors } = useApp();
  const [expanded, setExpanded] = useState(false);
  const l = messages.events;
  const { place, online } = event;

  const link = (label: string, url: string) => (
    <Pressable
      accessibilityRole="link"
      hitSlop={8}
      onPress={() => Linking.openURL(url)}
    >
      <Text style={{ color: colors.blue, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
  const line = (text: string) => (
    <Text selectable style={{ color: colors.ink }}>
      {text}
    </Text>
  );

  return (
    <Card
      title={localized(event.name, locale)}
      meta={[localized(event.when, locale), event.organization]
        .filter(Boolean)
        .join(" · ")}
      trailing={<Heart id={event.slug} />}
      onPress={() => router.push(`/meetings/event/${event.slug}`)}
      hasControls
    >
      <EventBadge event={event} />
      <Text style={{ color: colors.ink }}>
        {[
          place ? `${place.name}, ${place.address}` : messages.finder.online,
          event.distanceKm != null
            ? formatDistance(event.distanceKm, locale)
            : "",
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        hitSlop={8}
        onPress={() => setExpanded(!expanded)}
      >
        <Text style={{ color: colors.blue, fontWeight: "700" }}>
          {expanded ? "▾" : "▸"} {messages.finder.showDetails}
        </Text>
      </Pressable>
      {expanded ? (
        <>
          {event.summary ? line(localized(event.summary, locale)) : null}
          {event.cost
            ? line(`${l.cost}: ${localized(event.cost, locale)}`)
            : null}
          {event.topic
            ? line(
                (messages.addictions as Record<string, string>)[event.topic] ??
                  event.topic,
              )
            : null}
          {place
            ? link(
                messages.finder.directions,
                directionsUrl(place.lat, place.lng),
              )
            : null}
          {online
            ? line(
                `${l.meetingId}: ${online.meetingId}${online.passcode ? ` · ${l.passcode}: ${online.passcode}` : ""}`,
              )
            : null}
          {online ? link(l.joinOnline, online.url) : null}
          {link(l.website, event.url)}
        </>
      ) : null}
    </Card>
  );
}
