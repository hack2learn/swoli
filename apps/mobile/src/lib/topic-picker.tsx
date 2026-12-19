import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useApp } from "./app";

/** Banner showing the chosen topic; tapping it opens a picker. The choice stays on this device. */
export function TopicBanner() {
  const { messages: m, colors, topic, setTopic } = useApp();
  const [open, setOpen] = useState(false);
  const names = m.addictions as Record<string, string>;
  const topics = Object.keys(names);
  const label = topic ? names[topic] : null;
  const all = m.finder.allAddictions;

  const choose = (slug: string | null) => {
    setTopic(slug);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={label ?? all}
        onPress={() => setOpen(true)}
        style={[
          styles.banner,
          {
            backgroundColor: colors["tint-green"],
            borderColor: colors["tint-green-line"],
          },
        ]}
      >
        <Text style={{ color: colors.ink }}>
          <Text style={{ fontWeight: "700" }}>
            {label ? m.home.showingFor.strong(label) : m.home.showingAll.strong}
          </Text>
        </Text>
        <Text style={[styles.change, { color: colors.blue }]}>
          {label ?? all} ▾
        </Text>
      </Pressable>

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityLabel="Close"
        />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <ScrollView>
            {[null, ...topics].map((slug) => {
              const selected = slug === topic;
              return (
                <Pressable
                  key={slug ?? "all"}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => choose(slug)}
                  style={[styles.option, { borderColor: colors.line }]}
                >
                  <Text
                    style={{
                      color: colors.ink,
                      fontWeight: selected ? "800" : "400",
                      fontSize: 17,
                    }}
                  >
                    {selected ? "✓ " : ""}
                    {slug ? names[slug] : all}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
    minHeight: 44,
  },
  change: { fontWeight: "700" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    maxHeight: "70%",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 32,
  },
  option: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
});
