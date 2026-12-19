import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useApp } from "./app";
import { useDragToClose } from "./drag-sheet";
import { useTabBarInset } from "./tab-bar";

/**
 * Sheet that rises from behind the floating tab bar. Render it as the last child of the screen's root view,
 * never in a Modal, so the tab bar stays on top of it.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  /** Gets `dismiss`, which slides the sheet away and then calls onClose. */
  children: (dismiss: () => void) => ReactNode;
}) {
  const { colors } = useApp();
  const barInset = useTabBarInset();
  const sheet = useDragToClose(onClose);
  const [keyboard, setKeyboard] = useState(0);

  useEffect(() => {
    if (open) sheet.show();
  }, [open, sheet]);

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      sheet.dismiss();
      return true;
    });
    return () => back.remove();
  }, [open, sheet]);

  // On iOS the keyboard covers the tab bar; Android resizes the window, so both move up on their own.
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    const show = Keyboard.addListener("keyboardWillShow", (e) =>
      setKeyboard(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener("keyboardWillHide", () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (!open) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={styles.backdrop}
        accessibilityLabel={closeLabel}
        onPress={() => sheet.dismiss()}
      />
      <View style={styles.clip}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              paddingBottom: 12 + Math.max(barInset, keyboard),
            },
            sheet.style,
          ]}
        >
          <View {...sheet.handlers} style={styles.grab}>
            <View style={[styles.handle, { backgroundColor: colors.line }]} />
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.navy }]}
            >
              {title}
            </Text>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 10 }}
          >
            {children(() => sheet.dismiss())}
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Transparent: only the card moves; the screen above stays as it is but still closes the sheet on tap.
  backdrop: { flex: 1 },
  clip: {
    maxHeight: "85%",
    flexShrink: 1,
    overflow: "hidden",
    marginHorizontal: 12,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheet: {
    flexShrink: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  grab: { paddingTop: 10, paddingBottom: 12, alignItems: "center", gap: 10 },
  handle: { width: 40, height: 5, borderRadius: 3 },
  title: { fontSize: 20, fontWeight: "800" },
});
