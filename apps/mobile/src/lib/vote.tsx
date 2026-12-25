import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { call, useAccount } from "./account";
import { useApp } from "./app";

/** Up and down votes on a meeting or an activity. Signed out, a tap opens the account screen, as hearts do. */
export function Vote({
  kind,
  id,
  votes,
  myVote,
}: {
  kind: "meeting" | "activity";
  /** A meeting id, or an activity slug. */
  id: number | string;
  votes: number;
  myVote: number;
}) {
  const { user } = useAccount();
  const { colors, messages } = useApp();
  const l = messages.votes;
  // Shows the optimistic tally until the server's reply, and follows new props when a list reloads.
  const [tally, setTally] = useState({ votes, myVote });
  useEffect(() => setTally({ votes, myVote }), [votes, myVote]);

  async function vote(value: 1 | -1) {
    if (!user) return router.push("/account");
    const prev = tally;
    const mine = value === prev.myVote ? 0 : value;
    setTally({ votes: prev.votes + mine - prev.myVote, myVote: mine });
    const path =
      kind === "meeting"
        ? `/api/v1/meetings/${id}/vote`
        : `/api/v1/activities/${encodeURIComponent(String(id))}/vote`;
    try {
      const r = await call(path, {
        method: "POST",
        body: JSON.stringify({ value }),
      });
      if (r.ok)
        setTally({
          votes: Number(r.data.votes),
          myVote: Number(r.data.myVote),
        });
      else setTally(prev);
    } catch {
      setTally(prev);
    }
  }

  const button = (value: 1 | -1, label: string) => {
    const on = tally.myVote === value;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: on }}
        hitSlop={10}
        onPress={() => vote(value)}
      >
        <Ionicons
          name={
            value === 1
              ? on
                ? "arrow-up-circle"
                : "arrow-up-circle-outline"
              : on
                ? "arrow-down-circle"
                : "arrow-down-circle-outline"
          }
          size={26}
          color={on ? colors.blue : colors.muted}
        />
      </Pressable>
    );
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-end",
        gap: 8,
      }}
    >
      {button(1, l.up)}
      <Text
        accessibilityLabel={l.score(tally.votes)}
        style={{
          color: colors.ink,
          fontWeight: "700",
          minWidth: 24,
          textAlign: "center",
        }}
      >
        {tally.votes}
      </Text>
      {button(-1, l.down)}
    </View>
  );
}
