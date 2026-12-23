import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  forTopic,
  localized,
  upcomingEvents,
  type EventKind,
} from "@swoli/resources";
import { useApp } from "../../../../lib/app";
import { useAccount } from "../../../../lib/account";
import { eventPins, openEventPin } from "../../../../lib/event-card";
import { EventRow } from "../../../../lib/event-row";
import { PinMap } from "../../../../lib/pin-map";
import { Card, Screen } from "../../../../lib/ui";

export default function CityEvents() {
  const { city: slug } = useLocalSearchParams<{ city: string }>();
  const { content, events, locale, messages, colors, topic } = useApp();
  const { favorites } = useAccount();
  const [chosen, setChosen] = useState<EventKind | null>(null);
  const city = content.activityCities.find((c) => c.slug === slug);
  const title = city
    ? localized(city.name, locale)
    : messages.sections.events.title;
  const all = upcomingEvents(events).filter(
    (e) => e.city === slug && forTopic(e, topic),
  );
  const kinds = [...new Set(all.map((e) => e.kind))];
  const kind = chosen && kinds.includes(chosen) ? chosen : null;
  const shown = kind ? all.filter((e) => e.kind === kind) : [...all];
  // Hearted ones first (the sort keeps the date order otherwise).
  shown.sort(
    (a, b) => Number(favorites.has(b.slug)) - Number(favorites.has(a.slug)),
  );

  return (
    <Screen title={title} toTop>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}
      >
        {title}
      </Text>
      <PinMap
        minSpan={0.2}
        pins={eventPins(shown, locale)}
        onOpen={(id) => openEventPin(id, shown)}
      />
      {all.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {[null, ...kinds].map((k) => (
            <Pressable
              key={k ?? "all"}
              accessibilityRole="button"
              accessibilityState={{ selected: kind === k }}
              onPress={() => setChosen(k)}
              style={{
                borderWidth: 1,
                borderRadius: 999,
                paddingHorizontal: 14,
                minHeight: 36,
                justifyContent: "center",
                borderColor: kind === k ? colors.green : colors.line,
                backgroundColor:
                  kind === k ? colors["tint-green"] : colors.card,
              }}
            >
              <Text
                style={{
                  color: kind === k ? colors["green-text"] : colors.ink,
                  fontWeight: "600",
                }}
              >
                {k ? messages.events.kinds[k] : messages.activities.all}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {shown.map((e) => (
        <EventRow key={e.slug} event={e} />
      ))}
      {all.length === 0 ? (
        <Card title={messages.events.empty} />
      ) : (
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          {messages.events.confirm}
        </Text>
      )}
    </Screen>
  );
}
