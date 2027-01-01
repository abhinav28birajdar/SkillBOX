import { router } from "expo-router";
import { View, Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Action, Label, Page, usePalette } from "@/components/platform/ui";
const options = [
  {
    kind: "customer",
    title: "Learner",
    icon: "book-outline",
    detail: "Learn a skill, explore courses and find classes on the map.",
    action: "Create learner account",
  },
  {
    kind: "business",
    title: "Coach",
    icon: "easel-outline",
    detail:
      "Apply to teach, publish courses and share a public training venue once approved.",
    action: "Start instructor application",
  },
] as const;
export default function Role() {
  const c = usePalette();
  return (
    <Page title="How do you want to start?">
      <Label muted>
        Choose where to start. Coaches can learn and teach with one account.
      </Label>
      {options.map((o) => (
        <Pressable
          key={o.kind}
          accessibilityRole="button"
          accessibilityLabel={o.action}
          onPress={() =>
            router.push({
              pathname: "/signup",
              params: { intent: o.kind === "business" ? "teach" : "learn" },
            })
          }
          style={({ pressed }) => ({
            padding: 22,
            gap: 12,
            borderRadius: 28,
            opacity: pressed ? 0.82 : 1,
            backgroundColor: o.kind === "customer" ? c.card : c.tint,
          })}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                padding: 13,
                backgroundColor: "#ffffff",
                borderRadius: 20,
              }}
            >
              <Ionicons color="#0083ff" name={o.icon} size={27} />
            </View>
            <Ionicons name="arrow-forward-circle" size={34} color={c.ink} />
          </View>
          <Text
            style={{
              fontFamily: c.title,
              color: c.ink,
              fontSize: 30 * c.scale,
              letterSpacing: -1,
            }}
          >
            {o.title}
          </Text>
          <Text
            style={{
              fontFamily: c.body,
              color: c.ink,
              fontSize: 16 * c.scale,
              lineHeight: 23 * c.scale,
            }}
          >
            {o.detail}
          </Text>
          <Text
            style={{
              fontFamily: c.bold,
              color: c.ink,
              fontSize: 15 * c.scale,
            }}
          >
            {o.action}
          </Text>
        </Pressable>
      ))}
      <Action
        quiet
        label="Already registered? Sign in"
        onPress={() => router.push("/login")}
      />
    </Page>
  );
}
