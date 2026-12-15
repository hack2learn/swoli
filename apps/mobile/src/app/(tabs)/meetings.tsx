import { Card, Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";

export default function Meetings() {
  const es = useApp().locale === "es";
  return (
    <Screen title={es ? "Reuniones" : "Meetings"}>
      <Card
        title={es ? "Próximamente" : "Coming soon"}
        body={
          es
            ? "La búsqueda de reuniones llegará en la próxima versión. Mientras tanto, usa soberwayoflife.org."
            : "Meeting search is coming in the next version. Until then, use soberwayoflife.org."
        }
      />
    </Screen>
  );
}
