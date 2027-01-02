import { router } from "expo-router";
import { shadow } from "@/components/platform/Surfaces";
import {
  View,
  Pressable,
  Text,
  useWindowDimensions,
  Platform,
} from "react-native";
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
  const wide = useWindowDimensions().width >= 640;
  return (
    <Page title="How do you want to start?">
      <Label muted>
        Choose where to start. Coaches can learn and teach with one account.
      </Label>
      <View style={{ flexDirection: wide ? "row" : "column", gap: c.space.sm }}>
        {options.map((o) => (
          <Pressable
            key={o.kind}
            accessibilityRole="button"
            accessibilityLabel={Platform.OS === "web" ? undefined : o.action}
            accessibilityHint={o.detail}
            onPress={() =>
              router.push({
                pathname: "/signup",
                params: { intent: o.kind === "business" ? "teach" : "learn" },
              })
            }
            style={({ pressed }) => ({
              ...shadow(c),
              ...(wide ? { flex: 1 } : {}),
              padding: wide ? c.space.md : c.space.sm,
              gap: c.space.xs,
              borderRadius: c.radius.card,
              borderWidth: 1,
              borderColor: c.line,
              opacity: pressed ? 0.82 : 1,
              backgroundColor: c.surface,
            })}
          >
            <View
              aria-hidden
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  padding: 8,
                  backgroundColor: c.tint,
                  borderRadius: c.radius.input,
                }}
              >
                <Ionicons color={c.accent} name={o.icon} size={24} />
              </View>
              <Ionicons name="arrow-forward" size={24} color={c.accent} />
            </View>
            <Text
              style={{
                fontFamily: c.title,
                color: c.ink,
                fontSize: c.size.heading,
                letterSpacing: -0.5,
              }}
            >
              {o.title}
            </Text>
            <Text
              style={{
                fontFamily: c.body,
                color: c.muted,
                flexGrow: 1,
                fontSize: c.size.body,
                lineHeight: c.leading.body,
              }}
            >
              {o.detail}
            </Text>
            <Text
              style={{
                fontFamily: c.bold,
                color: c.accent,
                fontSize: c.size.body,
                paddingTop: 8,
              }}
            >
              {o.action}
            </Text>
          </Pressable>
        ))}
      </View>
      <Action
        quiet
        label="Already registered? Sign in"
        onPress={() => router.push("/login")}
      />
    </Page>
  );
}
