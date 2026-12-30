import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Action,
  MenuRow,
  Label,
  useRows,
} from "@/components/platform/ui";
import { Filters } from "@/components/platform/DiscoveryCards";

export default function Coursework() {
  const { user } = useAuth(),
    id = user!.id,
    params = useLocalSearchParams<{ teach?: string }>(),
    teaching = user!.role === "teacher" && params.teach === "1",
    [filter, select] = useState("All"),
    [page, go] = useState(0);
  const { value, status } = useRows(
    async () => {
      const roster = teaching
        ? []
        : await read(db.from("enrollments").select("course").eq("student", id));
      if (!teaching && !roster.length) return { rows: [], more: false };
      const list = db.from("courses").select("id,title");
      const classes = await read(
        teaching
          ? list.eq("teacher", id)
          : list.in(
              "id",
              roster.map((r) => r.course),
            ),
      );
      if (!classes.length) return { rows: [], more: false };
      let query = db
        .from("lessons")
        .select("id,title,course,position,deadline,kind,question_count")
        .in(
          "course",
          classes.map((c) => c.id),
        )
        .order("course")
        .order("position");
      if (teaching || filter === "Assignments")
        query = query.eq("kind", "assignment");
      else if (filter === "Quizzes") query = query.eq("kind", "quiz");
      else query = query.in("kind", ["quiz", "assignment"]);
      const items = await read(query.range(page * 25, page * 25 + 25)),
        ids = items.map((l) => l.id);
      if (!items.length) return { rows: [], more: false };
      const work = db
        .from("submissions")
        .select("student,lesson,score,feedback")
        .in("lesson", ids);
      const [submissions, attempts] = await Promise.all([
        read(teaching ? work : work.eq("student", id)),
        teaching
          ? []
          : read(
              db
                .from("attempts")
                .select("lesson,created_at,passed,correct_count,expired")
                .eq("student", id)
                .in("lesson", ids)
                .order("created_at", { ascending: false }),
            ),
      ]);
      return {
        more: items.length > 25,
        rows: items.slice(0, 25).map((lesson) => ({
          lesson,
          course: classes.find((c) => c.id === lesson.course)?.title,
          reviews: submissions.filter((s) => s.lesson === lesson.id),
          results: attempts.filter((a) => a.lesson === lesson.id),
        })),
      };
    },
    [id, teaching, filter, page].join("/"),
    "submissions",
    teaching ? undefined : "student=eq." + id,
  );
  return (
    <Page title={teaching ? "Assignment review" : "Coursework"}>
      {!teaching && (
        <Filters
          options={["All", "Assignments", "Quizzes"]}
          selected={filter}
          onSelect={(s) => {
            select(s);
            go(0);
          }}
        />
      )}
      {status}
      {value && !value.rows.length && (
        <Panel>
          <Label>
            {teaching
              ? "Your course assignments will appear here."
              : "No coursework in this view yet."}
          </Label>
          {!teaching && (
            <Action
              label="Explore courses"
              onPress={() => router.push("/explore")}
            />
          )}
        </Panel>
      )}
      {value?.rows.map(({ lesson, course, reviews, results }) => (
        <Panel key={lesson.id}>
          <MenuRow
            label={lesson.title}
            hint={course}
            icon={
              lesson.kind === "quiz"
                ? "help-circle-outline"
                : "document-text-outline"
            }
            onPress={() =>
              router.push({
                pathname: "/lessons/[id]/video",
                params: { id: lesson.id },
              })
            }
          />
          {lesson.deadline && (
            <Label muted>
              Due {new Date(lesson.deadline).toLocaleString()}
            </Label>
          )}
          {teaching ? (
            <Label>
              {reviews.filter((r) => r.score === null).length} awaiting review ·{" "}
              {reviews.length} submitted
            </Label>
          ) : lesson.kind === "quiz" ? (
            <>
              <Label>
                {results.some((a) => a.passed)
                  ? "Passed"
                  : results.length + " of 3 attempts used"}
              </Label>
              {results.map((a, i) => (
                <Label key={i} muted>
                  {new Date(a.created_at).toLocaleDateString()} ·{" "}
                  {a.expired ? "Timed out" : a.passed ? "Passed" : "Not passed"}
                  {a.correct_count !== null
                    ? " · " + a.correct_count + "/" + lesson.question_count
                    : ""}
                </Label>
              ))}
            </>
          ) : (
            <Label>
              {!reviews.length
                ? "Not submitted"
                : reviews[0].score === null
                  ? "Awaiting review"
                  : reviews[0].score +
                    "/100 · " +
                    (reviews[0].feedback || "Graded")}
            </Label>
          )}
        </Panel>
      ))}
      {page > 0 && (
        <Action label="Previous" quiet onPress={() => go(page - 1)} />
      )}
      {value?.more && <Action label="Next" onPress={() => go(page + 1)} />}
    </Page>
  );
}
