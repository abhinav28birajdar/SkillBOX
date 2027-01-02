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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {tour.map(([title], n) => (
            <View
              key={title}
              style={{
                height: 8,
                width: n === i ? 24 : 8,
                borderRadius: 8,
                backgroundColor: n === i ? c.accent : c.muted + "66",
              }}
            />
          ))}
        </View>
        <Pressable
          accessibilityLabel={i === 2 ? "Review tour" : "Next"}
          accessibilityRole="button"
          onPress={() => step((i + 1) % 3)}
          style={{
            minHeight: 48,
            justifyContent: "center",
            paddingHorizontal: 8,
          }}
        >
          <Text
            style={{
              color: c.accent,
              fontFamily: c.bold,
              fontSize: c.size.body,
            }}
          >
            {i === 2 ? "Review tour" : "Next"} →
          </Text>
        </Pressable>
      </View>
      <View style={{ gap: c.space.xs }}>
        <Action
          label="Get started"
          onPress={() => router.push("/role-selection")}
        />
        <Action label="Sign in" quiet onPress={() => router.push("/login")} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Action
            plain
            label="Explore free courses"
            onPress={() => router.push("/browse")}
          />
          <Action
            plain
            label="Help and contact"
            onPress={() => router.push("/help")}
          />
        </View>
      </View>
      <Policies />
    </Page>
  );
}
