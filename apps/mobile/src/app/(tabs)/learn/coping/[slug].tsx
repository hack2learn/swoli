import { Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { COPING_GUIDES, localized } from "@swoli/resources";
import { Glass } from "../../../../lib/glass";
import { Screen } from "../../../../lib/ui";
import { useApp } from "../../../../lib/app";

export default function CopingGuide() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { locale, colors, dark } = useApp();
  const guide = COPING_GUIDES.find((g) => g.slug === slug);
  if (!guide) return <Screen title=""></Screen>;
  const title = localized(guide.title, locale);
  return (
    <Screen title={title}>
      <Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}>
        {title}
      </Text>
      <Text style={{ color: colors.ink, fontSize: 16 }}>{localized(guide.intro, locale)}</Text>
      <Glass dark={dark} solid={false}>
        {guide.steps.map((step, i) => (
          <Text key={i} style={{ color: colors.ink, fontSize: 16, paddingVertical: 6 }}>
            <Text style={{ fontWeight: "800", color: colors["green-text"] }}>{i + 1}. </Text>
            {localized(step, locale)}
          </Text>
        ))}
      </Glass>
      <Text style={{ color: colors.ink, fontSize: 16 }}>{localized(guide.closing, locale)}</Text>
    </Screen>
  );
}
