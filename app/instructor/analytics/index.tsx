import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Page, Panel, Label, useRows } from "@/components/platform/ui";
export default function Analytics() {
  const id = useAuth().user!.id;
  const { value, status } = useRows(
    async () => {
      const courses = await read(
        db.from("courses").select("id,title").eq("teacher", id),
      );
      if (!courses.length) return [];
      const ids = courses.map((c) => c.id);
      const [roster, lessons, reviews] = await Promise.all([
        read(db.from("enrollments").select("course,student").in("course", ids)),
        read(db.from("lessons").select("course,id").in("course", ids)),
        read(db.from("reviews").select("course,rating").in("course", ids)),
      ]);
      const history = lessons.length
        ? await read(
            db
              .from("progress")
              .select("student,lesson")
              .eq("completed", true)
              .in(
                "lesson",
                lessons.map((l) => l.id),
              ),
          )
        : [];
      return courses.map((c) => {
        const members = roster.filter((e) => e.course === c.id);
        const curriculum = lessons.filter((l) => l.course === c.id);
        const ratings = reviews.filter((r) => r.course === c.id);
        const completed = members.filter(
          (m) =>
            curriculum.length &&
            curriculum.every((l) =>
              history.some((p) => p.student === m.student && p.lesson === l.id),
            ),
        );
        return {
          ...c,
          enrolled: members.length,
          completed: completed.length,
          rating: ratings.length
            ? (
                ratings.reduce((n, r) => n + r.rating, 0) / ratings.length
              ).toFixed(1)
            : "No reviews",
        };
      });
    },
    id,
    "activity_updates",
  );
  return (
    <Page title="Course analytics">
      {status}
      {value?.length === 0 && (
        <Label>Create a course to see its activity.</Label>
      )}
      {value?.map((c) => (
        <Panel key={c.id}>
          <Label title>{c.title}</Label>
          <Label>
            {c.enrolled} enrolled · {c.completed} completed
          </Label>
          <Label>Rating · {c.rating}</Label>
        </Panel>
      ))}
    </Page>
  );
}
