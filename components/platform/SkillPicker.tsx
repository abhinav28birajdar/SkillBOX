import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Field, Label, MenuRow, usePalette } from "./ui";
import { filterTopics, skills, topicGroups, type Skill } from "./skills";

export function SkillPicker({
  pick,
  other,
}: {
  pick: (skill: Skill) => void;
  other?: () => void;
}) {
  const c = usePalette();
  const [visible, show] = useState(false),
    [query, search] = useState(""),
    [group, select] = useState("");
  const results = filterTopics(query);
  const list = query.trim() ? results : results.filter((g) => g.name === group);
  const close = () => {
    show(false);
    search("");
    select("");
  };
  const back = () => {
    if (group || query) {
      search("");
      select("");
    } else close();
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="All skills"
        onPress={() => show(true)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 26,
          gap: 7,
          paddingHorizontal: 15,
          backgroundColor: c.fill,
          opacity: pressed ? 0.75 : 1,
          minHeight: 48,
        })}
      >
        <Ionicons name="grid-outline" size={18} color={c.onFill} />
        <Text
          style={{
            color: c.onFill,
            fontFamily: c.bold,
            fontSize: 14 * c.scale,
          }}
        >
          All skills
        </Text>
      </Pressable>
      <Modal
        visible={visible}
        onRequestClose={back}
        animationType="slide"
        transparent
      >
        <SafeAreaView
          style={{
            flex: 1,
            backgroundColor: "#071d3e66",
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              backgroundColor: c.paper,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              padding: 20,
              gap: 12,
              width: "100%",
              height: "94%",
              maxWidth: 630,
              alignSelf: "center",
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              {!!(group || query) && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="All categories"
                  hitSlop={10}
                  onPress={back}
                >
                  <Ionicons name="arrow-back" size={24} color={c.accent} />
                </Pressable>
              )}
              <View style={{ flex: 1 }}>
                <Label title>
                  {query ? "Search results" : group || "Explore skills"}
                </Label>
                <Label muted>
                  {query || group
                    ? list.reduce((n, g) => n + g.topics.length, 0) + " matches"
                    : skills.length +
                      " skills · " +
                      topicGroups.length +
                      " categories"}
                </Label>
              </View>
              <Pressable
                accessibilityLabel="Close skills"
                accessibilityRole="button"
                onPress={close}
                style={{
                  padding: 10,
                  backgroundColor: c.card,
                  borderRadius: 24,
                }}
              >
                <Ionicons name="close" size={24} color={c.ink} />
              </Pressable>
            </View>
            <Field
              label="Search skills and categories"
              value={query}
              onChangeText={search}
              maxLength={80}
            />
            <ScrollView
              key={group + query}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
            >
              {!query.trim() && !group ? (
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}
                >
                  {topicGroups.map((g) => (
                    <Pressable
                      key={g.name}
                      accessibilityLabel={g.name}
                      accessibilityRole="button"
                      onPress={() => select(g.name)}
                      style={({ pressed }) => ({
                        width: "48%",
                        gap: 5,
                        borderRadius: 22,
                        padding: 14,
                        backgroundColor: pressed ? c.tint : c.card,
                      })}
                    >
                      <View
                        style={{
                          borderRadius: 15,
                          alignSelf: "flex-start",
                          padding: 9,
                          backgroundColor: c.tint,
                        }}
                      >
                        <Ionicons name={g.icon} color={c.accent} size={23} />
                      </View>
                      <Text
                        style={{
                          fontFamily: c.bold,
                          color: c.ink,
                          fontSize: 16 * c.scale,
                        }}
                      >
                        {g.name}
                      </Text>
                      <Label muted>{g.topics.length} skills</Label>
                    </Pressable>
                  ))}
                </View>
              ) : (
                list.map((g) => (
                  <View
                    key={g.name}
                    style={{
                      padding: 14,
                      gap: 4,
                      backgroundColor: c.card,
                      borderRadius: 24,
                    }}
                  >
                    {!!query && <Label muted>{g.name}</Label>}
                    {g.topics.map((t) => (
                      <MenuRow
                        key={t[0]}
                        icon={t[1]}
                        label={t[0]}
                        onPress={() => {
                          close();
                          pick(t);
                        }}
                      />
                    ))}
                  </View>
                ))
              )}
              {!!query.trim() && !list.length && (
                <Label muted>
                  No matching skills. Try a different spelling.
                </Label>
              )}
              {other && (
                <MenuRow
                  label="Other"
                  icon="add-circle-outline"
                  hint="Teach a skill of your own"
                  onPress={() => {
                    close();
                    other();
                  }}
                />
              )}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}
