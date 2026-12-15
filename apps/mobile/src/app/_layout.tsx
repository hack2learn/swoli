import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { AppProvider, useApp } from "../lib/app";

function Loading() {
  const { ready, dark } = useApp();
  const opacity = useRef(new Animated.Value(1)).current;
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    Animated.timing(opacity, { toValue: 0, duration: 500, delay: 1500, useNativeDriver: true }).start(() =>
      setGone(true),
    );
  }, [ready, opacity]);
  if (gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap, { opacity }]}>
      <Image source={require("../../assets/hero.webp")} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(13,47,107,0.45)" }]} />
      <Image
        accessibilityLabel="Sober Way of Life"
        source={dark ? require("../../assets/logo-dark.webp") : require("../../assets/logo.webp")}
        style={styles.logo}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <Stack screenOptions={{ headerShown: false }} />
      <Loading />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  logo: { width: 200, height: 200 },
});
