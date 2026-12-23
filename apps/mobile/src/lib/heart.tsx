import { Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useAccount } from "./account";
import { useApp } from "./app";

export function Heart({
  id,
  size = 26,
}: {
  /** A meeting id, or an event slug. */
  id: number | string;
  size?: number;
}) {
  const { user, favorites, toggleFavorite } = useAccount();
  const { locale, dark } = useApp();
  const on = favorites.has(id);
  const es = locale === "es";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        on
          ? es
            ? "Quitar de guardados"
            : "Remove from saved"
          : es
            ? typeof id === "string"
              ? "Guardar evento"
              : "Guardar reunión"
            : typeof id === "string"
              ? "Save event"
              : "Save meeting"
      }
      accessibilityState={{ selected: on }}
      hitSlop={10}
      onPress={() => (user ? toggleFavorite(id) : router.push("/account"))}
    >
      <Ionicons
        name={on ? "heart" : "heart-outline"}
        size={size}
        color={dark ? "#ff6b81" : "#b3001b"}
      />
    </Pressable>
  );
}
