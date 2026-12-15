import { Pressable, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { COPING_GUIDES, localized } from "@swoli/resources";
import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";

export default function CopingGuide() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { locale, colors } = useApp();
  const guide = COPING_GUIDES.find((g) => g.slug === slug);
  const back = (
    <Pressable accessibilityRole="link" onPress={() => router.back()}>
      <Text style={{ color: colors.blue, fontWeight: "700" }}>← {locale === "es" ? "Volver" : "Back"}</Text>
    </Pressable>
  );
  if (!guide) return <Screen title="">{back}</Screen>;
  const title = localized(guide.title, locale);
  return (
    <Screen title={title}>
      {back}
      <Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}>
        {title}
      </Text>
      <Text style={{ color: colors.ink, fontSize: 16 }}>{localized(guide.intro, locale)}</Text>
      {guide.steps.map((step, i) => (
        <Card key={i} title={`${i + 1}.`} body={localized(step, locale)} />
      ))}
      <Text style={{ color: colors.ink, fontSize: 16 }}>{localized(guide.closing, locale)}</Text>
    </Screen>
  );
}
