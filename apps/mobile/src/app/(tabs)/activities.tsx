import { localized } from "@swoli/resources";
import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";

export default function Activities() {
  const { locale, content } = useApp();
  return (
    <Screen title={locale === "es" ? "Actividades" : "Activities"}>
      {content.activityCities.map((city) => (
        <Card
          key={city.slug}
          title={localized(city.name, locale)}
          meta={`${city.country} · ${content.activities.filter((a) => a.city === city.slug).length}`}
          body={localized(city.summary, locale)}
        />
      ))}
    </Screen>
  );
}
