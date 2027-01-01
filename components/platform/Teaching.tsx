import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";

export function Teaching({
  mode,
}: {
  mode: "Students" | "Course insights" | "Course questions" | "Revenue";
}) {
  const id = useAuth().user!.id;
  const { value, status } = useRows(
    async () => {
      const courses = await read(db.from("courses").select().eq("teacher", id));
      if (!courses.length) return [];
      const ids = courses.map((c) => c.id);
      const [members, lessons, posts] = await Promise.all([
        read(db.from("enrollments").select().in("course", ids)),
        read(
          db
            .from("lessons")
            .select("id,course,title")
            .in("course", ids)
            .order("position"),
        ),
        mode === "Course questions"
          ? read(
              db
                .from("posts")
                .select()
                .in("course", ids)
                .is("parent", null)
                .order("created_at", { ascending: false }),
            )
          : [],
      ]);
      const history = lessons.length
        ? await read(
            db
              .from("progress")
              .select("lesson,student")
              .in(
                "lesson",
                lessons.map((l) => l.id),
              )
              .eq("completed", true),
          )
        : [];
      return courses.map((c) => ({
        ...c,
        students: members.filter((m) => m.course === c.id),
        lessons: lessons
          .filter((l) => l.course === c.id)
          .map((l) => ({
            ...l,
            completed: history
              .filter((h) => h.lesson === l.id)
              .map((h) => h.student),
          })),
        questions: posts.filter((p) => p.course === c.id),
      }));
    },
    id + mode,
    mode === "Course questions" ? "posts" : "activity_updates",
  );
  return (
    <Page title={mode}>
      {status}
      {mode === "Revenue" && (
        <Label>
          Only free enrollment is enabled. There is no payment or payout
          provider.
        </Label>
      )}
      {value?.length === 0 && <Label>Create a course to see activity.</Label>}
      {value?.map((c) => (
        <Panel key={c.id}>
          <Label title>{c.title}</Label>
          <Label muted>
            {c.status} · {c.students.length} learners
          </Label>
          {mode === "Students" &&
            c.students.map((m) => (
              <Label key={m.student}>
                Member {m.student.slice(0, 8)} · joined{" "}
                {new Date(m.created_at).toLocaleDateString()} ·{" "}
                {
                  c.lessons.filter((l) => l.completed.includes(m.student))
                    .length
                }
                /{c.lessons.length} complete
              </Label>
            ))}
          {mode === "Course insights" &&
            c.lessons.map((l) => (
              <Label key={l.id}>
                {l.title} · {l.completed.length}/{c.students.length} complete
              </Label>
            ))}
          {mode === "Course questions" && (
            <>
              {!c.questions.length && <Label>No discussion topics yet.</Label>}
              {c.questions.map((p) => (
                <Action
                  key={p.id}
                  quiet
                  label={p.body.slice(0, 140)}
                  onPress={() =>
                    router.push({
                      pathname: "/forums",
                      params: { course: c.id, topic: p.id },
                    })
                  }
                />
              ))}
            </>
          )}
          {mode === "Revenue" && (
            <Label>
              {c.price === 0
                ? "Free enrollments · no charges"
                : "Transactions unavailable"}
            </Label>
          )}
          <Action
            quiet
            label="View course"
            onPress={() =>
              router.push({ pathname: "/courses/[id]", params: { id: c.id } })
            }
          />
        </Panel>
      ))}
    </Page>
  );
}
