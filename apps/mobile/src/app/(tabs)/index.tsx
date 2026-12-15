import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";

export default function Home() {
  const { locale, content } = useApp();
  const es = locale === "es";
  return (
    <Screen title="Sober Way of Life">
      <Card
        title={es ? "Bienvenido" : "Welcome"}
        body={
          es
            ? "Reuniones, actividades sobrias y herramientas para afrontar, sin cuentas ni rastreo."
            : "Meetings, sober activities and coping tools, with no accounts and no tracking."
        }
      />
      <Card
        title={es ? "Actividades" : "Activities"}
        meta={`${content.activities.length} · ${content.activityCities.length} ${es ? "ciudades" : "cities"}`}
      />
    </Screen>
  );
}
