import { Text } from "react-native";
import { router } from "expo-router";
import { forTopic, localized, upcomingEvents } from "@swoli/resources";
import { useApp } from "../../../../lib/app";
import { PinMap } from "../../../../lib/pin-map";
import { Card, Screen } from "../../../../lib/ui";

export default function EventCities() {
  const { content, events, locale, messages, colors, topic } = useApp();
  const l = messages.events;
  const byCity = Map.groupBy(
    upcomingEvents(events).filter((e) => forTopic(e, topic)),
    (e) => e.city,
  );
  const cities = [...byCity].flatMap(([slug, list]) => {
    const city = content.activityCities.find((c) => c.slug === slug);
    return city ? [{ city, events: list }] : [];
  });
  const open = (slug: string) => router.push(`/meetings/events/${slug}`);

  return (
    <Screen title={messages.sections.events.title} toTop>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}
      >
        {messages.sections.events.title}
      </Text>
      <PinMap
        minSpan={20}
        pins={cities.map(({ city, events }) => ({
          id: city.slug,
          lat: city.center[1],
          lng: city.center[0],
          title: `${localized(city.name, locale)} · ${l.count(events.length)}`,
        }))}
        onOpen={open}
      />
      {cities.map(({ city, events }) => (
        <Card
          key={city.slug}
          title={localized(city.name, locale)}
          meta={`${city.country} · ${l.count(events.length)}`}
          // Soonest first, so this is the next one.
          body={localized(events[0]!.when, locale)}
          onPress={() => open(city.slug)}
        />
      ))}
      {cities.length === 0 ? <Card title={l.empty} /> : null}
    </Screen>
  );
}
