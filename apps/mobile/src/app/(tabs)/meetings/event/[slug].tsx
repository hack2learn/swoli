import { Linking } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { localized } from "@swoli/resources";
import { useApp } from "../../../../lib/app";
import { EventCard, eventPins } from "../../../../lib/event-card";
import { directionsUrl } from "../../../../lib/directions";
import { Heart } from "../../../../lib/heart";
import { PinMap } from "../../../../lib/pin-map";
import { Card, Screen } from "../../../../lib/ui";

/** One event with its place on a map, like the page of a meeting. */
export default function EventDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { events, locale, messages } = useApp();
  const event = events.find((e) => e.slug === slug);
  if (!event)
    return (
      <Screen title="">
        <Card title={messages.events.empty} />
      </Screen>
    );
  const { place } = event;
  return (
    <Screen title={localized(event.name, locale)}>
      <Card
        title={localized(event.when, locale)}
        trailing={<Heart id={event.slug} />}
      />
      {place ? (
        <PinMap
          height={220}
          pins={eventPins([event], locale)}
          onOpen={() => Linking.openURL(directionsUrl(place.lat, place.lng))}
        />
      ) : null}
      <EventCard event={event} />
    </Screen>
  );
}
