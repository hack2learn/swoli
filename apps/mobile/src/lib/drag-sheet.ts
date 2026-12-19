import { useMemo, useRef } from "react";
import { Animated, PanResponder } from "react-native";

const OFF = 900;

/**
 * Slide-up sheet that can be dragged down to close. Spread `handlers` on the grab area and `style` on the sheet;
 * call `show()` when the modal opens and `dismiss(then)` to slide it away before closing.
 */
export function useDragToClose(onClose: () => void) {
  const y = useRef(new Animated.Value(OFF)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const api = useMemo(() => {
    const dismiss = (then?: () => void) =>
      Animated.timing(y, {
        toValue: OFF,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        (then ?? close.current)();
      });
    const show = () => {
      y.setValue(OFF);
      Animated.spring(y, {
        toValue: 0,
        damping: 22,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    };
    const handlers = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: (_, g) => g.dy > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderTerminate: () =>
        Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 80 || g.vy > 0.5) dismiss();
        else Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
      },
    }).panHandlers;
    // Stable identity, so callers can list it in effect deps without re-running show() on every render.
    return {
      handlers,
      show,
      dismiss,
      style: { transform: [{ translateY: y }] },
    };
  }, [y]);
  return api;
}
