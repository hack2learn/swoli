import { Pressable, Text } from "react-native";
import { router } from "expo-router";
import { useAccount } from "./account";
import { useApp } from "./app";

export function Heart({ id, size = 24 }: { id: number; size?: number }) {
  const { user, favorites, toggleFavorite } = useAccount();
  const { locale, dark } = useApp();
  const on = favorites.has(id);
  const es = locale === "es";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? (es ? "Quitar de guardados" : "Remove from saved") : es ? "Guardar reunión" : "Save meeting"}
      accessibilityState={{ selected: on }}
      hitSlop={10}
      onPress={() => (user ? toggleFavorite(id) : router.push("/account"))}
    >
      <Text style={{ fontSize: size, color: dark ? "#ff6b81" : "#b3001b" }}>{on ? "♥" : "♡"}</Text>
    </Pressable>
  );
}
