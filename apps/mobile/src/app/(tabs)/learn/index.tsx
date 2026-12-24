import { Linking } from "react-native";
import { router } from "expo-router";
import {
  copingGuidesFor,
  findResources,
  localized,
  therapiesFor,
} from "@swoli/resources";
import { Card, Screen } from "../../../lib/ui";
import { useApp } from "../../../lib/app";
import { TopicBanner } from "../../../lib/topic-picker";
import { useSegment } from "../../../lib/tab-bar";
import { GeneralReadingCard } from "../../../lib/readings";

type Topic = Parameters<typeof therapiesFor>[0];

export default function Learn() {
  const { locale, topic } = useApp();
  const es = locale === "es";
  const seg = useSegment("learn");
  const t = topic as Topic;
  const guides = copingGuidesFor(t, false);
  const therapies = therapiesFor(t);
  const resources = findResources({ topic: t ?? undefined });
  const open = (url: string) => () => Linking.openURL(url);
  return (
    <Screen title={es ? "Aprender" : "Learn"}>
      <TopicBanner />
      {seg === "coping" &&
        guides.map((g) => (
          <Card
            key={g.slug}
            title={localized(g.title, locale)}
            body={localized(g.summary, locale)}
            onPress={() => router.push(`/learn/coping/${g.slug}`)}
          />
        ))}
      {seg === "therapies" &&
        therapies.map((x) => (
          <Card
            key={x.slug}
            title={localized(x.name, locale)}
            body={localized(x.summary, locale)}
            onPress={open(x.url)}
          />
        ))}
      {seg === "daily" && <GeneralReadingCard />}
      {seg !== "coping" &&
        seg !== "therapies" &&
        (() => {
          const list = resources
            .filter((r) => r.type === seg)
            .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          if (list.length === 0)
            return (
              <Card
                title={
                  es
                    ? "Nada aquí todavía para este tema."
                    : "Nothing here yet for this topic."
                }
              />
            );
          return list.map((r) => (
            <Card
              key={r.id}
              title={r.name}
              body={localized(r.summary, locale)}
              meta={r.organization}
              onPress={open(r.url)}
            />
          ));
        })()}
    </Screen>
  );
}
