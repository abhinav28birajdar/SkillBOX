import { router } from "expo-router";
import { View, Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Action, Label, Page, usePalette } from "@/components/platform/ui";
const options = [
  {
    kind: "customer",
    title: "Customer",
    icon: "book-outline",
    detail: "Learn a skill, explore courses and find classes on the map.",
    action: "Create learner account",
  },
  {
    kind: "business",
    title: "Business",
    icon: "storefront-outline",
    detail:
      "Apply to teach, publish courses and share a public training venue once approved.",
    action: "Start instructor application",
  },
] as const;
export default function Role() {
  const c = usePalette();
  return (
    <Page title="How do you want to start?">
      <Label muted>Choose how you’ll use SkillBOX.</Label>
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
            backgroundColor: o.kind === "customer" ? c.tint : c.gold,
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
                backgroundColor: "#fffdf3",
                borderRadius: 20,
              }}
            >
              <Ionicons color="#103e33" name={o.icon} size={27} />
            </View>
            <Ionicons
              name="arrow-forward-circle"
              size={34}
              color={o.kind === "customer" ? c.ink : "#18362b"}
            />
          </View>
          <Text
            style={{
              fontFamily: c.title,
              color: o.kind === "customer" ? c.ink : "#18362b",
              fontSize: 30 * c.scale,
              letterSpacing: -1,
            }}
          >
            {o.title}
          </Text>
          <Text
            style={{
              fontFamily: c.body,
              color: o.kind === "customer" ? c.ink : "#18362b",
              fontSize: 16 * c.scale,
              lineHeight: 23 * c.scale,
            }}
          >
            {o.detail}
          </Text>
          <Text
            style={{
              fontFamily: c.bold,
              color: o.kind === "customer" ? c.ink : "#18362b",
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
