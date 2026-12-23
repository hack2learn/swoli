import { Linking, Text } from "react-native";
import { localized, upcomingEvents } from "@swoli/resources";
import { useApp } from "../../../lib/app";
import { directionsUrl } from "../../../lib/directions";
import { EventCard } from "../../../lib/event-card";
import { PinMap } from "../../../lib/pin-map";
import { Card, Screen } from "../../../lib/ui";

export default function Events() {
  const { content, locale, messages, colors } = useApp();
  const events = upcomingEvents(content.events);
  const pins = events.flatMap((e) =>
    e.place
      ? [
          {
            id: e.slug,
            lat: e.place.lat,
            lng: e.place.lng,
            title: localized(e.name, locale),
            description: localized(e.when, locale),
          },
        ]
      : [],
  );
  return (
    <Screen title={messages.sections.events.title} toTop>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}
      >
        {messages.sections.events.title}
      </Text>
      <PinMap
        pins={pins}
        minSpan={0.2}
        onOpen={(id) => {
          const pin = pins.find((p) => p.id === id);
          if (pin) void Linking.openURL(directionsUrl(pin.lat, pin.lng));
        }}
      />
      {events.map((e) => (
        <EventCard key={e.slug} event={e} />
      ))}
      {events.length === 0 ? (
        <Card title={messages.events.empty} />
      ) : (
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          {messages.events.confirm}
        </Text>
      )}
    </Screen>
  );
}
