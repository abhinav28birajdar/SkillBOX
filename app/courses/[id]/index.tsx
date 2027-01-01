import { useState, useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { nextLesson } from "@/components/platform/curriculum";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Field,
  Label,
  MenuRow,
  Action,
  useRows,
} from "@/components/platform/ui";
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    { user } = useAuth();
  const [reason, explain] = useState(""),
    [confirm, ask] = useState(false);
  const [rating, rate] = useState(""),
    [body, set] = useState("");
  const {
    value: v,
    status,
    refresh,
  } = useRows(
    async () => {
      const course = await read(
        db.from("courses").select("*").eq("id", id).single(),
      );
      const [lessons, roster, saved, reviews, teacher, progress] =
        await Promise.all([
          read(
            db.from("lessons").select("*").eq("course", id).order("position"),
          ),
          read(db.from("enrollments").select("student").eq("course", id)),
          read(db.from("wishlist").select("course").eq("course", id)),
          read(db.from("reviews").select("*").eq("course", id)),
          read(db.rpc("person", { person_id: course.teacher })),
          read(db.from("progress").select("*").eq("student", user!.id)),
        ]);
      const preview =
        !lessons.length && course.status === "published"
          ? (JSON.parse(await read(db.rpc("syllabus", { cid: id }))) as {
              title: string;
              module: string;
              position: number;
              kind: string;
            }[])
          : [];
      return {
        preview,
        course,
        lessons,
        roster,
        saved,
        reviews,
        teacher: teacher[0],
        progress,
        own: course.teacher === user!.id,
        enrolled: roster.some((e) => e.student === user!.id),
        next: nextLesson(lessons, progress),
      };
    },
    id + "." + user?.id,
    "activity_updates",
  );
  const viewer = user?.id,
    record = v && !v.own && v.course.status === "published";
  useEffect(() => {
    if (!record || !viewer) return;
    void db
      .from("recent_courses")
      .upsert(
        { student: viewer, course: id, viewed: new Date().toISOString() },
        { onConflict: "student,course" },
      )
      .then(() => undefined);
  }, [id, viewer, record]);
  return (
    <Page title={v?.course.title || "Course"}>
      {status}
      {v && (
        <>
          <Panel>
            <Label muted>
              {v.teacher?.name || "Instructor"} · {v.course.language} ·{" "}
              {v.course.difficulty} · Free
            </Label>
            {v.teacher && (
              <Action
                quiet
                label="Instructor profile"
                onPress={() =>
                  router.push({
                    pathname: "/profile/[id]",
                    params: { id: v.course.teacher },
                  })
                }
              />
            )}
            <Label>{v.course.description}</Label>
            <Label>{v.course.outcomes}</Label>
            {v.course.status === "archived" && (
              <Label>Archived · Available to existing learners</Label>
            )}
            {v.own && v.course.status !== "draft" && (
              <Panel>
                <Field
                  label="Reason for changing availability"
                  value={reason}
                  maxLength={500}
                  onChangeText={(s) => {
                    explain(s);
                    ask(false);
                  }}
                />
                <Action
                  quiet
                  disabled={reason.trim().length < 3}
                  label={
                    (confirm ? "Confirm · " : "") +
                    (v.course.status === "archived"
                      ? "Reopen enrollment"
                      : "Archive and keep current learners")
                  }
                  onPress={async () => {
                    if (!confirm) {
                      ask(true);
                      return;
                    }
                    await read(
                      db.rpc("archive_course", {
                        cid: id,
                        archived: v.course.status !== "archived",
                        reason,
                      }),
                    );
                    ask(false);
                    explain("");
                    refresh();
                  }}
                />
              </Panel>
            )}
            {v.own ? (
              <Label>
                {v.roster.length}{" "}
                {v.roster.length === 1 ? "learner" : "learners"}
              </Label>
            ) : v.enrolled ? (
              <>
                {v.next ? (
                  <Action
                    label={v.next.label}
                    onPress={() =>
                      router.push({
                        pathname: "/lessons/[id]/video",
                        params: { id: v.next!.id },
                      })
                    }
                  />
                ) : (
                  !!v.lessons.length && (
                    <Label>
                      All lessons completed. Choose a lesson below to review it.
                    </Label>
                  )
                )}
                <Action
                  quiet
                  label="Ask the instructor"
                  onPress={async () => {
                    const threadId = await read(
                      db.rpc("contact_teacher", { cid: id }),
                    );
                    router.push({
                      pathname: "/messages/[threadId]",
                      params: { threadId },
                    });
                  }}
                />
              </>
            ) : v.course.status === "published" ? (
              <Action
                label="Enroll for free"
                onPress={() =>
                  router.push({ pathname: "/payment", params: { course: id } })
                }
              />
            ) : null}
            <Action
              quiet
              label={
                v.saved.length ? "Remove from wishlist" : "Save to wishlist"
              }
              onPress={async () => {
                if (v.saved.length)
                  await read(db.from("wishlist").delete().eq("course", id));
                else await read(db.from("wishlist").insert({ course: id }));
                refresh();
              }}
            />
            {(v.own || v.enrolled) && (
              <Action
                label="Discussion"
                onPress={() =>
                  router.push({ pathname: "/forums", params: { course: id } })
                }
              />
            )}
            {(v.own || v.enrolled) && (
              <Action
                label="Classes"
                onPress={() =>
                  router.push({ pathname: "/classes", params: { course: id } })
                }
              />
            )}
          </Panel>
          {(v.own || v.enrolled) && (
            <Action
              quiet
              label="Study groups"
              onPress={() =>
                router.push({ pathname: "/groups", params: { course: id } })
              }
            />
          )}
          {(v.own || v.enrolled) && (
            <Panel>
              <MenuRow
                icon="megaphone-outline"
                label="Course announcements"
                onPress={() =>
                  router.push({
                    pathname: "/announcements",
                    params: { course: id },
                  })
                }
              />
            </Panel>
          )}
          <Label title>Curriculum</Label>
          {!!v.preview.length && (
            <Panel>
              <Label muted>Enroll to open the lessons and resources.</Label>
              {v.preview.map((l) => (
                <Label key={l.position}>
                  {l.position}. {l.module} · {l.title} · {l.kind}
                </Label>
              ))}
            </Panel>
          )}
          {v.lessons.map((l) => (
            <Panel key={l.id}>
              <Label muted>
                {l.module} · {l.kind}
              </Label>
              <Action
                label={
                  (v.progress.some((p) => p.lesson === l.id && p.completed)
                    ? "✓ "
                    : "") + l.title
                }
                onPress={() =>
                  router.push({
                    pathname: "/lessons/[id]/video",
                    params: { id: l.id },
                  })
                }
              />
            </Panel>
          ))}
          <Label title>Reviews</Label>
          {!v.own && (
            <Action
              quiet
              label="Report course"
              onPress={() =>
                router.push({
                  pathname: "/support",
                  params: { subject: "Course " + id },
                })
              }
            />
          )}
          {v.reviews.length === 0 && <Label>No reviews yet.</Label>}
          {v.reviews.map((r) => (
            <Panel key={r.student}>
              <Label>
                {r.rating}/5 · {r.body}
              </Label>
            </Panel>
          ))}
          {v.enrolled && (
            <Panel>
              <Field label="Rating (1–5)" value={rating} onChangeText={rate} />
              <Field label="Your review" value={body} onChangeText={set} />
              <Action
                label="Save review"
                onPress={async () => {
                  const patch = { rating: Number(rating), body };
                  if (v.reviews.some((r) => r.student === user!.id))
                    await read(
                      db
                        .from("reviews")
                        .update(patch)
                        .eq("student", user!.id)
                        .eq("course", id)
                        .select()
                        .single(),
                    );
                  else
                    await read(
                      db.from("reviews").insert({ ...patch, course: id }),
                    );
                  refresh();
                }}
              />
            </Panel>
          )}
        </>
      )}
    </Page>
  );
}
