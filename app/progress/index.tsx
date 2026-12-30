import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Page, Panel, Label, useRows } from "@/components/platform/ui";
export default function Progress() {
  const id = useAuth().user!.id;
  const { value, status } = useRows(
    async () => {
      const enrolled = await read(
        db.from("enrollments").select("course").eq("student", id),
      );
      if (!enrolled.length) return [];
      const ids = enrolled.map((e) => e.course);
      const [courses, lessons, history] = await Promise.all([
        read(db.from("courses").select("id,title").in("id", ids)),
        read(
          db
            .from("lessons")
            .select("id,title,course,position")
            .in("course", ids)
            .order("position"),
        ),
        read(
          db
            .from("progress")
            .select("*")
            .eq("student", id)
            .order("updated_at", { ascending: false }),
        ),
      ]);
      return courses.map((course) => {
        const curriculum = lessons.filter((l) => l.course === course.id);
        const records = history.filter((p) =>
          curriculum.some((l) => l.id === p.lesson),
        );
        const done = records.filter((p) => p.completed).length;
        const next = curriculum.find(
          (l) => !records.some((p) => p.lesson === l.id && p.completed),
        );
        return { ...course, total: curriculum.length, done, next, records };
      });
    },
    id,
    "progress",
    "student=eq." + id,
  );
  return (
    <Page title="Study history">
      {status}
      <Panel>
        <Action
          label="Focus timer"
          quiet
          onPress={() => router.push("/learning/study-timer")}
        />
        <Action
          label="Assignments and quiz results"
          quiet
          onPress={() => router.push("/assignments")}
        />
        <Action
          label="Bookmarks"
          quiet
          onPress={() => router.push("/bookmarks")}
        />
        <Action
          label="Flashcards"
          quiet
          onPress={() => router.push("/learning/flashcards")}
        />
        <Action
          label="Code notebook"
          quiet
          onPress={() => router.push("/learning/code-editor")}
        />
        <Action
          label="Learning goals"
          quiet
          onPress={() => router.push("/learning-paths")}
        />
      </Panel>
      {value?.length === 0 && (
        <Label>Enroll in a course to start tracking progress.</Label>
      )}
      {value?.map((c) => (
        <Panel key={c.id}>
          <Label title>{c.title}</Label>
          <Label>
            {c.done} of {c.total} lessons complete
          </Label>
          {c.records.map((p) => (
            <Label muted key={p.lesson}>
              {new Date(p.updated_at).toLocaleString()} ·{" "}
              {p.completed ? "Completed" : p.seconds + " seconds"}
            </Label>
          ))}
          {c.next && (
            <Action
              label={"Continue · " + c.next.title}
              onPress={() =>
                router.push({
                  pathname: "/lessons/[id]/video",
                  params: { id: c.next!.id },
                })
              }
            />
          )}
        </Panel>
      ))}
      <Action
        quiet
        label="Study timer"
        onPress={() => router.push("/learning/study-timer")}
      />
      <Panel>
        <Label title>Learning tools</Label>
        <Action
          quiet
          label="Achievements"
          onPress={() => router.push("/achievements")}
        />
        <Action
          quiet
          label="Lesson help"
          onPress={() => router.push("/ai-tutor")}
        />
        <Action
          quiet
          label="Mind maps"
          onPress={() => router.push("/learning/mind-maps")}
        />
        <Action
          quiet
          label="Practice test"
          onPress={() => router.push("/learning/practice-test")}
        />
        <Action
          quiet
          label="Design studio"
          onPress={() => router.push("/learning/design-studio")}
        />
        <Action
          quiet
          label="Simulations"
          onPress={() => router.push("/learning/simulations")}
        />
      </Panel>
    </Page>
  );
}
