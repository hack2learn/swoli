import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";
import { TopicBanner } from "../../lib/topic-picker";

export default function Meetings() {
  const { locale, topic, messages } = useApp();
  const es = locale === "es";
  const label = topic
    ? ((messages.addictions as Record<string, string>)[topic] ?? topic)
    : null;
  return (
    <Screen title={es ? "Reuniones" : "Meetings"}>
      <TopicBanner />
      <Card
        title={
          label
            ? es
              ? `Reuniones de ${label}: próximamente`
              : `${label} meetings: coming soon`
            : es
              ? "Próximamente"
              : "Coming soon"
        }
        body={
          es
            ? "La búsqueda de reuniones llegará en la próxima versión. Mientras tanto, usa soberwayoflife.org."
            : "Meeting search is coming in the next version. Until then, use soberwayoflife.org."
        }
      />
    </Screen>
  );
}
