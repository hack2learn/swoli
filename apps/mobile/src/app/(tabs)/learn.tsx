import { Fragment } from "react";
import { Linking, Text } from "react-native";
import { router } from "expo-router";
import {
  copingGuidesFor,
  findResources,
  localized,
  therapiesFor,
} from "@swoli/resources";
import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";
import { TopicBanner } from "../../lib/topic-picker";
import { useSegment } from "../../lib/tab-bar";

type Topic = Parameters<typeof therapiesFor>[0];

const SECTIONS = [
  ["helpline", "Helplines", "Líneas de ayuda"],
  ["program", "Support programs", "Programas de apoyo"],
  ["treatment", "Treatment", "Tratamiento"],
  ["literature", "Reading", "Lectura"],
  ["tool", "Tools", "Herramientas"],
  ["guide", "Guides", "Guías"],
  ["harm-reduction", "Harm reduction", "Reducción de daños"],
] as const;

export default function Learn() {
  const { locale, topic, colors } = useApp();
  const es = locale === "es";
  const seg = useSegment("learn");
  const t = topic as Topic;
  const guides = copingGuidesFor(t, false);
  const therapies = therapiesFor(t);
  const resources = findResources({ topic: t ?? undefined });
  const heading = (text: string) => (
    <Text
      accessibilityRole="header"
      style={{ fontSize: 20, fontWeight: "700", color: colors.ink, marginTop: 16 }}
    >
      {text}
    </Text>
  );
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
            onPress={() => router.push(`/coping/${g.slug}`)}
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
      {seg === "resources" && SECTIONS.map(([type, en, esLabel]) => {
        const list = resources
          .filter((r) => r.type === type)
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        if (list.length === 0) return null;
        return [
          <Fragment key={`h-${type}`}>{heading(es ? esLabel : en)}</Fragment>,
          ...list.map((r) => (
            <Card
              key={r.id}
              title={r.name}
              body={localized(r.summary, locale)}
              meta={r.organization}
              onPress={open(r.url)}
            />
          )),
        ];
      })}
    </Screen>
  );
}
