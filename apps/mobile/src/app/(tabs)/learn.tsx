import { localized } from "@swoli/resources";
import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";

export default function Learn() {
  const { locale, content } = useApp();
  const guides = content.copingGuides
    .filter((g) => g.reviewed)
    .sort((a, b) => a.order - b.order);
  return (
    <Screen title={locale === "es" ? "Aprender" : "Learn"}>
      {guides.map((g) => (
        <Card key={g.slug} title={localized(g.title, locale)} body={localized(g.summary, locale)} />
      ))}
      {content.therapies.map((t) => (
        <Card key={t.slug} title={localized(t.name, locale)} body={localized(t.summary, locale)} />
      ))}
    </Screen>
  );
}
