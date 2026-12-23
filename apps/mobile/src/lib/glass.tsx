import { useEffect, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Image,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { BlurView } from "expo-blur";
import { useApp } from "./app";

export function useAccessibility() {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    AccessibilityInfo.isReduceTransparencyEnabled().then(setSolid);
    const a = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    const b = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setSolid,
    );
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return { reduceMotion, solid };
}

/** The full-screen photo behind every main view, with a navy tint in dark mode. */
export function Backdrop() {
  const { dark } = useApp();
  const { width, height } = useWindowDimensions();
  const tablet = Math.min(width, height) >= 600;
  const background = tablet
    ? width > height
      ? // eslint-disable-next-line @typescript-eslint/no-require-imports
        require("../../assets/screen-background-tablet-landscape.png")
      : // eslint-disable-next-line @typescript-eslint/no-require-imports
        require("../../assets/screen-background-tablet.png")
    : // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("../../assets/screen-background.png");
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={background}
        style={{ position: "absolute", top: 0, left: 0, width, height }}
        resizeMode="cover"
        accessible={false}
      />
      {dark && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(8,18,40,0.55)" },
          ]}
        />
      )}
    </View>
  );
}

export function Glass({
  children,
  dark,
  solid,
  style,
  onPress,
  label,
  grouped = true,
}: {
  children: ReactNode;
  dark: boolean;
  solid: boolean;
  style?: object;
  onPress?: () => void;
  label?: string;
  /** False lets screen readers reach the controls inside a pressable card. */
  grouped?: boolean;
}) {
  const fill = solid
    ? dark
      ? "rgba(13,27,52,0.96)"
      : "rgba(255,255,255,0.96)"
    : dark
      ? "rgba(13,27,52,0.55)"
      : "rgba(205,215,232,0.72)";
  const body = (
    <>
      {!solid && (
        <BlurView
          intensity={40}
          tint={dark ? "dark" : "light"}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      <View
        style={[
          styles.shine,
          {
            backgroundColor: dark
              ? "rgba(255,255,255,0.25)"
              : "rgba(255,255,255,0.9)",
          },
        ]}
      />
      <View style={styles.glassInner}>{children}</View>
    </>
  );
  const frame = [
    styles.glass,
    { borderColor: dark ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.85)" },
    style,
  ];
  if (!onPress) return <View style={frame}>{body}</View>;
  return (
    <Pressable
      accessible={grouped}
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        frame,
        { transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glass: {
    borderWidth: 1,
    borderRadius: 20,
    overflow: "hidden",
    minHeight: 44,
  },
  glassInner: { padding: 16, gap: 4 },
  shine: { position: "absolute", top: 0, left: 16, right: 16, height: 1 },
});

/** Translucent fill for inputs, chips and toggles sitting on glass. */
export function glassFill(dark: boolean): string {
  return dark ? "rgba(255,255,255,0.12)" : "rgba(205,215,232,0.6)";
}
