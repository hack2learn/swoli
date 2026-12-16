import { useMemo, useRef } from "react";
import { Animated, PanResponder } from "react-native";

/** Drag-down-to-close for a bottom sheet. Spread `handlers` on the grab area, `style` on the sheet. */
export function useDragToClose(onClose: () => void) {
  const y = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const handlers = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: (_, g) => g.dy > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 80 || g.vy > 0.5) {
            Animated.timing(y, { toValue: 800, duration: 180, useNativeDriver: true }).start(() => {
              close.current();
              y.setValue(0);
            });
          } else {
            Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
          }
        },
      }).panHandlers,
    [y],
  );
  return { handlers, style: { transform: [{ translateY: y }] } };
}
