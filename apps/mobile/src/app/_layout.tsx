import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, useWindowDimensions } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import splashPhone from "../../assets/splash.png";
import splashTablet from "../../assets/splash-tablet.png";
import splashTabletLandscape from "../../assets/splash-tablet-landscape.png";
import { Stack } from "expo-router";
import { AppProvider, useApp } from "../lib/app";
import { AccountProvider } from "../lib/account";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Loading() {
  const { ready } = useApp();
  const { width, height } = useWindowDimensions();
  const tablet = Math.min(width, height) >= 600;
  const opacity = useRef(new Animated.Value(1)).current;
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    Animated.timing(opacity, {
      toValue: 0,
      duration: 500,
      delay: 1500,
      useNativeDriver: true,
    }).start(() => setGone(true));
  }, [ready, opacity]);
  if (gone) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.wrap, { opacity }]}
    >
      <Image
        accessibilityLabel="Sober Way of Life"
        source={
          tablet
            ? width > height
              ? splashTabletLandscape
              : splashTablet
            : splashPhone
        }
        style={{ width, height }}
        resizeMode="cover"
      />
    </Animated.View>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <AccountProvider>
        <Stack screenOptions={{ headerShown: false }} />
        <Loading />
      </AccountProvider>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: "#0d2f6b",
    zIndex: 1000,
    elevation: 1000,
    alignItems: "center",
    justifyContent: "center",
  },
});
