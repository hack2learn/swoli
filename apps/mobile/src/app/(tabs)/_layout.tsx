import { Tabs } from "expo-router";
import { useApp } from "../../lib/app";

const LABELS = {
  en: { index: "Home", meetings: "Meetings", activities: "Activities", learn: "Learn", help: "Help" },
  es: { index: "Inicio", meetings: "Reuniones", activities: "Actividades", learn: "Aprender", help: "Ayuda" },
} as const;

export default function TabsLayout() {
  const { locale, colors } = useApp();
  const l = LABELS[locale];
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.green,
        tabBarStyle: { backgroundColor: colors.card },
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.navy,
      }}
    >
      {(Object.keys(l) as (keyof typeof l)[]).map((name) => (
        <Tabs.Screen key={name} name={name} options={{ title: l[name] }} />
      ))}
    </Tabs>
  );
}
