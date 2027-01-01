import { SkillPicker } from "./SkillPicker";
import { ScrollView, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { skills, type Skill } from "./skills";
import { Label, usePalette } from "./ui";
export function TopicShelf({
  choose,
  other,
  selected,
  topics = skills,
  heading = "Find your next skill",
}: {
  choose?: (topic: Skill) => void;
  other?: () => void;
  selected?: string;
  topics?: readonly Skill[];
  heading?: string;
}) {
  const c = usePalette();
  const pick = (topic: Skill) =>
    choose
      ? choose(topic)
      : router.push({ pathname: "/ai-tutor", params: { topic: topic[0] } });
  const current = topics.find((t) => t[0] === selected);
  const choices = current
    ? [current, ...topics.filter((t) => t !== current)]
    : topics;
  return (
    <View style={{ gap: 10 }}>
      {!!heading && <Label title>{heading}</Label>}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        <SkillPicker pick={pick} other={other} />
        {choices.slice(0, 9).map((topic) => {
          const [name, icon] = topic,
            active = name === selected;
          return (
            <Pressable
              accessibilityLabel={name}
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => pick(topic)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                borderRadius: 28,
                padding: 5,
                paddingRight: 15,
                backgroundColor: active ? c.fill : c.card,
                opacity: pressed ? 0.7 : 1,
                borderWidth: 1,
                borderColor: c.line,
              })}
            >
              <View
                style={{
                  borderRadius: 22,
                  padding: 10,
                  backgroundColor: active ? "#fff" : c.tint,
                }}
              >
                <Ionicons
                  name={icon}
                  size={20}
                  color={active ? c.blue : c.accent}
                />
              </View>
              <Text
                style={{
                  color: active ? c.onFill : c.ink,
                  fontSize: 14 * c.scale,
                  fontFamily: c.bold,
                }}
              >
                {name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
