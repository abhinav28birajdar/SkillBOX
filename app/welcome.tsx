import { Policies } from "@/components/platform/Policies";
import { router } from "expo-router";
import { useState } from "react";
import { Image, View } from "react-native";
import { Page, Panel, Label, Action } from "@/components/platform/ui";
const tour = [
  [
    "Learn at your pace",
    "Explore courses by skill, language and difficulty. Save the ones you want to take later.",
  ],
  [
    "Work with your class",
    "Ask the instructor a question, exchange ideas in a study group and reserve a place in a scheduled class.",
  ],
  [
    "Build a record of your work",
    "Track lessons, submit assignments and earn a certificate when you finish the course. Leaderboard participation is optional.",
  ],
];
export default function Welcome() {
  const [i, step] = useState(0);
  return (
    <Page title={tour[i][0]} back={false}>
      <Panel>
        <Image
          source={require("../assets/images/icon.png")}
          style={{ width: 100, height: 100, borderRadius: 24 }}
        />
        <Label muted>
          Welcome · {i + 1} of {tour.length}
        </Label>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {tour.map(([title], j) => (
            <View
              key={title}
              style={{
                height: 5,
                flex: 1,
                borderRadius: 6,
                backgroundColor: j <= i ? "#655ee7" : "#cac9e9",
              }}
            />
          ))}
        </View>
        <Label>{tour[i][1]}</Label>
        <Action
          quiet
          label={i === tour.length - 1 ? "Review tour" : "Next"}
          onPress={() => step((i + 1) % tour.length)}
        />
      </Panel>
      <Action
        label="Get started"
        onPress={() => router.push("/role-selection")}
      />
      <Action label="Sign in" quiet onPress={() => router.push("/login")} />
      <Policies />
    </Page>
  );
}
