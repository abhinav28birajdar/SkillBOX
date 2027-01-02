import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { db, read } from "@/lib/client";
import { useRows, usePalette } from "./ui";

async function collect<T>(batch: (start: number, end: number) => Promise<T[]>) {
  const rows: T[] = [];
  for (let start = 0; ; start += 100) {
    const page = await batch(start, start + 99);
    rows.push(...page);
    if (page.length < 100) return rows;
  }
}

async function summary(owner: string) {
  const courses = await collect((a, b) =>
    read(
      db
        .from("courses")
        .select("id,status")
        .eq("teacher", owner)
        .order("id")
        .range(a, b),
    ),
  );
  const members = new Set<string>();
  let pending = 0;
  for (let i = 0; i < courses.length; i += 40) {
    const ids = courses.slice(i, i + 40).map((r) => r.id);
    const [learners, tasks] = await Promise.all([
      collect((a, b) =>
        read(
          db
            .from("enrollments")
            .select("student")
            .in("course", ids)
            .order("student")
            .order("course")
            .range(a, b),
        ),
      ),
      collect((a, b) =>
        read(
          db
            .from("lessons")
            .select("id")
            .eq("kind", "assignment")
            .in("course", ids)
            .order("id")
            .range(a, b),
        ),
      ),
    ]);
    learners.forEach((r) => members.add(r.student));
    for (let j = 0; j < tasks.length; j += 40) {
      const assignments = tasks.slice(j, j + 40).map((t) => t.id);
      const work = await collect((a, b) =>
        read(
          db
            .from("submissions")
            .select("lesson")
            .in("lesson", assignments)
            .is("score", null)
            .order("lesson")
            .order("student")
            .range(a, b),
        ),
      );
      pending += work.length;
    }
  }
  return [
    courses.filter((c) => c.status === "published").length,
    members.size,
    pending,
  ];
}
export function StudioSummary({ owner }: { owner: string }) {
  const c = usePalette();
  const { value, status } = useRows(
    () => summary(owner),
    owner,
    "activity_updates",
  );
  if (!value) return status;
  return (
    <View
      style={{
        padding: 16,
        gap: 8,
        borderRadius: 24,
        backgroundColor: c.navy,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name="pulse" size={21} color="#84deff" />
        <Text
          style={{
            color: "white",
            fontFamily: c.bold,
            fontSize: c.size.heading,
          }}
        >
          Your classes
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {["Published", "Learners", "To grade"].map((label, i) => (
          <View key={label} style={{ flex: 1, gap: 0 }}>
            <Text
              style={{
                fontFamily: c.bold,
                fontSize: c.size.page,
                color: "#ffffff",
              }}
            >
              {value[i]}
            </Text>
            <Text
              style={{
                fontFamily: c.body,
                fontSize: c.size.body,
                color: "#c9e4ff",
              }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
