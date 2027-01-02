import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TopicShelf } from "@/components/platform/TopicShelf";
import {
  advise,
  skills,
  type Skill,
  type Advice,
} from "@/components/platform/skills";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  usePalette,
  useRows,
} from "@/components/platform/ui";
type Turn = { question: string; answer: Advice };
export default function Tutor() {
  const { user } = useAuth(),
    c = usePalette(),
    { topic } = useLocalSearchParams<{ topic?: string }>();
  const defaultSkill = skills.find((t) => t[0] === topic);
  const interests = (user?.skills || "") + " " + (user?.interests || "");
  const [lessons, toggle] = useState(false),
    [input, type] = useState(""),
    [chat, save] = useState<Turn[]>(() =>
      defaultSkill
        ? [
            {
              question: defaultSkill[0],
              answer: advise(defaultSkill[0], interests),
            },
          ]
        : [],
    );
  const last = chat.at(-1)?.answer;
  const current = last?.topics.length === 1 ? last.topics[0] : undefined;
  function ask(q: string) {
    const question = q.trim().slice(0, 250);
    if (!question) return;
    save((old) => [
      ...old.slice(-11),
      { question, answer: advise(question, interests, current) },
    ]);
    type("");
  }
  const prompts = current
    ? ["Weekly plan", "How do I teach this skill?", "Other sports"]
    : [
        "What should I learn this year?",
        "Outdoor sports",
        "Musical instruments",
        "Technology",
      ];
  return (
    <Page title="Skill guide" scrollEndKey={lessons ? 0 : chat.length}>
      <View style={{ flexDirection: "row", gap: 9 }}>
        {["Ask the guide", "My lessons"].map((name, i) => (
          <View key={name} style={{ flex: 1 }}>
            <Action
              label={name}
              quiet={lessons !== (i === 1)}
              selected={lessons === (i === 1)}
              onPress={() => toggle(i === 1)}
            />
          </View>
        ))}
      </View>
      {lessons ? (
        <LessonSearch />
      ) : (
        <>
          <Panel>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View
                style={{
                  backgroundColor: c.blue,
                  padding: 12,
                  borderRadius: 30,
                }}
              >
                <Ionicons name="sparkles" size={22} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Label title>Hi, {user?.name.split(" ")[0]}!</Label>
                <Label muted>Practice tips on this device</Label>
              </View>
            </View>
            <Label>
              Tell me what you’d like to try. I can suggest a skill, plan your
              first week or help you teach a lesson.
            </Label>
          </Panel>
          {chat.map(({ question, answer }, i) => (
            <View key={i + question} style={{ gap: 10 }}>
              <View
                style={{
                  alignSelf: "flex-end",
                  backgroundColor: c.fill,
                  borderRadius: 22,
                  borderBottomRightRadius: 5,
                  padding: 15,
                  maxWidth: "90%",
                }}
              >
                <Text
                  style={{
                    color: c.onFill,
                    fontFamily: c.body,
                    fontSize: 16 * c.scale,
                  }}
                >
                  {question}
                </Text>
              </View>
              <View
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: c.card,
                  borderRadius: 22,
                  borderTopLeftRadius: 5,
                  padding: 16,
                  maxWidth: "96%",
                }}
              >
                <Label>{answer.text}</Label>
              </View>
            </View>
          ))}
          {current ? (
            <Matches key={current[0]} skill={current} />
          ) : (
            <TopicShelf
              heading={last ? "Try one of these" : "Explore topics"}
              topics={last?.topics}
              choose={(t) => ask(t[0])}
            />
          )}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
            {prompts.map((p) => (
              <Pressable
                key={p}
                accessibilityRole="button"
                accessibilityLabel={p}
                onPress={() => ask(p)}
                style={{
                  minHeight: 44,
                  justifyContent: "center",
                  borderRadius: 24,
                  paddingHorizontal: 14,
                  backgroundColor: c.tint,
                }}
              >
                <Text
                  style={{
                    fontFamily: c.bold,
                    color: c.accent,
                    fontSize: 14 * c.scale,
                  }}
                >
                  {p}
                </Text>
              </Pressable>
            ))}
          </View>
          <Field
            label="Ask about a skill"
            placeholder="Try football, coding or guitar"
            placeholderTextColor={c.muted}
            maxLength={250}
            value={input}
            onChangeText={type}
            onSubmitEditing={() => ask(input)}
            returnKeyType="send"
          />
          <Action
            label="Send question"
            disabled={!input.trim()}
            onPress={() => ask(input)}
          />
          {chat.length > 0 && (
            <Action
              quiet
              label="Clear chat"
              onPress={() => {
                save([]);
                type("");
              }}
            />
          )}
        </>
      )}
    </Page>
  );
}
function Matches({ skill }: { skill: Skill }) {
  const { value, status } = useRows(
    async () =>
      JSON.parse(
        await read(
          db.rpc("browse_courses", { term: skill[0], page_number: 0 }),
        ),
      ) as { id: string; title: string }[],
    skill[0],
    "activity_updates",
    "catalog",
  );
  return (
    <Panel>
      {status}
      {value?.length === 0 && (
        <Label muted>No published {skill[0].toLowerCase()} courses yet.</Label>
      )}
      {value?.slice(0, 3).map((item) => (
        <Action
          key={item.id}
          label={item.title}
          onPress={() =>
            router.push({ pathname: "/courses/[id]", params: { id: item.id } })
          }
        />
      ))}
      <Action
        label={"Find " + skill[0].toLowerCase() + " coaches"}
        onPress={() =>
          router.push({ pathname: "/map", params: { skill: skill[0] } })
        }
      />
    </Panel>
  );
}
function LessonSearch() {
  const [query, set] = useState(""),
    [term, search] = useState(""),
    id = useAuth().user!.id;
  const { value, status } = useRows(async () => {
    if (!term) return [];
    const ids = await read(
      db.from("enrollments").select("course").eq("student", id),
    );
    if (!ids.length) return [];
    return read(
      db
        .from("lessons")
        .select("id,title,body")
        .in(
          "course",
          ids.map((i) => i.course),
        )
        .ilike("body", "%" + term.replace(/[\\%_]/g, "\\$&") + "%")
        .limit(12),
    );
  }, id + term);
  return (
    <>
      <Panel>
        <Label>
          Search the text of your enrolled lessons for exact phrases.
        </Label>
        <Field label="Phrase" maxLength={90} value={query} onChangeText={set} />
        <Action
          label="Find passages"
          disabled={!query.trim()}
          onPress={() => search(query.trim())}
        />
      </Panel>
      {status}
      {!!term && value?.length === 0 && <Label>No matching passages.</Label>}
      {value?.map((l) => {
        const start = Math.max(
          0,
          l.body.toLowerCase().indexOf(term.toLowerCase()) - 65,
        );
        return (
          <Panel key={l.id}>
            <Label>{l.body.slice(start, start + 260)}</Label>
            <Action
              label={l.title}
              onPress={() =>
                router.push({
                  pathname: "/lessons/[id]/video",
                  params: { id: l.id },
                })
              }
            />
          </Panel>
        );
      })}
    </>
  );
}
