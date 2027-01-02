import { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import { usePalette, useRows } from "./ui";
import { streakStats } from "./streak";
export async function awardsFor(owner: string) {
  const list = [];
  for (let offset = 0; ; offset += 100) {
    const batch = await read(
      db
        .from("awards")
        .select("*")
        .eq("owner", owner)
        .order("earned_at", { ascending: false })
        .order("lesson")
        .range(offset, offset + 99),
    );
    list.push(...batch);
    if (batch.length < 100) return list;
  }
}
export function StreakCard() {
  const owner = useAuth().user!.id,
    c = usePalette();
  const [date, day] = useState(() => new Date().toDateString());
  useEffect(() => {
    const interval = setInterval(() => day(new Date().toDateString()), 60000);
    return () => clearInterval(interval);
  }, []);
  const { value, status } = useRows(
    () => awardsFor(owner),
    owner + date,
    "activity_updates",
    "owner=eq." + owner,
  );
  if (!value) return status;
  const { week, done, current } = streakStats(value);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={current + " day streak. View achievements"}
      onPress={() => router.push("/achievements")}
      style={({ pressed }) => ({
        backgroundColor: c.card,
        borderRadius: 24,
        padding: 16,
        gap: 8,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name="flame" size={23} color={done ? "#ff7943" : c.blue} />
        <Text
          style={{
            flex: 1,
            fontFamily: c.bold,
            color: c.ink,
            fontSize: c.size.heading,
          }}
        >
          {current} day streak
        </Text>
        <Ionicons name="arrow-forward" size={20} color={c.accent} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {week.map((d) => (
          <View key={d.label} style={{ alignItems: "center", gap: 4 }}>
            <Text
              style={{
                fontSize: c.size.caption,
                fontFamily: c.bold,
                color: d.today ? c.accent : c.muted,
              }}
            >
              {d.label}
            </Text>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                borderWidth: d.today ? 2 : 0,
                borderColor: c.blue,
                backgroundColor: d.active ? c.blue : c.tint,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {d.active ? (
                <Ionicons name="checkmark" size={20} color="#021125" />
              ) : (
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 4,
                    backgroundColor: d.today ? c.blue : c.muted,
                  }}
                />
              )}
            </View>
          </View>
        ))}
      </View>
      <Text
        style={{ fontFamily: c.body, color: c.muted, fontSize: c.size.caption }}
      >
        {done
          ? "Today’s lesson is in the books. See you tomorrow!"
          : current
            ? "Complete a new lesson today to keep your streak."
            : "Finish a new lesson to start your streak."}
      </Text>
    </Pressable>
  );
}
