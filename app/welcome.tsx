import { Policies } from "@/components/platform/Policies";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View, Pressable } from "react-native";
import { LoginHero } from "@/components/platform/LoginHero";
import { Page, Label, Action, usePalette } from "@/components/platform/ui";
const tour = [
  [
    "Learn at your pace",
    "Find a new skill, learn with an instructor and pick up right where you left off.",
  ],
  [
    "Work with your class",
    "Ask a question, exchange ideas in your study group or reserve a seat in a class.",
  ],
  [
    "Build a record of your work",
    "Submit assignments, follow your progress and earn a certificate for a completed course.",
  ],
];
export default function Welcome() {
  const [i, step] = useState(0),
    c = usePalette();
  return (
    <Page title={tour[i][0]} back={false} hero={<LoginHero key={i} welcome />}>
      <Label muted>{tour[i][1]}</Label>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {tour.map(([title], n) => (
            <View
              key={title}
              style={{
                height: 8,
                width: n === i ? 25 : 8,
                borderRadius: 6,
                backgroundColor: n === i ? c.accent : c.line,
              }}
            />
          ))}
        </View>
        <Pressable
          accessibilityLabel={i === 2 ? "Review tour" : "Next"}
          accessibilityRole="button"
          onPress={() => step((i + 1) % 3)}
          style={{ paddingVertical: 11, paddingHorizontal: 5 }}
        >
          <Text
            style={{
              color: c.accent,
              fontFamily: c.bold,
              fontSize: 16 * c.scale,
            }}
          >
            {i === 2 ? "Review tour" : "Next"} →
          </Text>
        </Pressable>
      </View>
      <Action
        label="Get started"
        onPress={() => router.push("/role-selection")}
      />
      <Action label="Sign in" quiet onPress={() => router.push("/login")} />
      <Action
        quiet
        label="Explore free courses"
        onPress={() => router.push("/browse")}
      />
      <Action
        quiet
        label="Help and contact"
        onPress={() => router.push("/help")}
      />
      <Policies />
    </Page>
  );
}
