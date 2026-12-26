import { AppState, Linking } from "react-native";
import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Field,
  Label,
  Action,
  useRows,
} from "@/components/platform/ui";
import type { Row } from "@/types/skillbox";
function Player({
  url,
  lid,
  start,
  revision,
  teacher,
  time,
}: {
  url: string;
  lid: string;
  start: number;
  revision: number;
  teacher: boolean;
  time: { current: number };
}) {
  const player = useVideoPlayer(url, (p) => {
    p.currentTime = start;
    p.timeUpdateEventInterval = 1;
  });
  const [error, setError] = useState("");
  const rev = useRef(revision);
  useEffect(() => {
    let queue = Promise.resolve(),
      last = start;
    const save = () => {
      const pos = time.current;
      if (teacher || pos === last) return;
      last = pos;
      queue = queue
        .then(async () => {
          await read(
            db.rpc("checkpoint", { lid, elapsed: pos, expected: rev.current }),
          );
          rev.current++;
          setError("");
        })
        .catch(() =>
          setError("Progress could not sync. Reopen the lesson to reload."),
        );
    };
    const clock = player.addListener("timeUpdate", (e) => {
      time.current = Math.floor(e.currentTime);
    });
    const pause = player.addListener("playingChange", (e) => {
      if (!e.isPlaying) save();
    });
    const app = AppState.addEventListener("change", (s) => {
      if (s !== "active") save();
    });
    const tick = setInterval(save, 30000);
    return () => {
      clearInterval(tick);
      clock.remove();
      pause.remove();
      app.remove();
      save();
    };
  }, [player, lid, teacher, time, start]);
  return (
    <>
      <VideoView
        player={player}
        nativeControls
        style={{ width: "100%", aspectRatio: 16 }}
      />
      <Label>{error}</Label>
    </>
  );
}
function Grade({
  work,
  refresh,
}: {
  work: Row<"submissions">;
  refresh: () => void;
}) {
  const [points, score] = useState(""),
    [comments, set] = useState("");
  return (
    <Panel>
      <Label>{work.body}</Label>
      {work.score === null ? (
        <>
          <Field
            label="Score out of 100"
            value={points}
            keyboardType="number-pad"
            onChangeText={score}
          />
          <Field label="Feedback" value={comments} onChangeText={set} />
          <Action
            label="Submit grade"
            disabled={!points}
            onPress={async () => {
              await read(
                db.rpc("grade", {
                  lid: work.lesson,
                  sid: work.student,
                  points: Number(points),
                  comments,
                }),
              );
              refresh();
            }}
          />
        </>
      ) : (
        <Label>
          {work.score}/100 · {work.feedback}
        </Label>
      )}
    </Panel>
  );
}
export default function Lesson() {
  const { id: lid, at } = useLocalSearchParams<{ id: string; at?: string }>(),
    { user } = useAuth();
  const [note, set] = useState(""),
    [response, write] = useState(""),
    time = useRef(0);
  const {
    value: v,
    status,
    refresh,
  } = useRows(async () => {
    const lesson = await read(
      db.from("lessons").select("*").eq("id", lid).single(),
    );
    const [course, progress, notes, work, attempts] = await Promise.all([
      read(
        db.from("courses").select("teacher").eq("id", lesson.course).single(),
      ),
      read(
        db
          .from("progress")
          .select("*")
          .eq("lesson", lid)
          .eq("student", user!.id)
          .maybeSingle(),
      ),
      read(db.from("notes").select("*").eq("lesson", lid).order("seconds")),
      read(db.from("submissions").select("*").eq("lesson", lid)),
      read(
        db.from("attempts").select("*").eq("lesson", lid).order("created_at"),
      ),
    ]);
    return {
      marked: await read(
        db.from("bookmarks").select("seconds").eq("lesson", lid).maybeSingle(),
      ),
      lesson,
      progress,
      notes,
      work,
      attempts,
      teacher: course.teacher === user!.id,
      url: lesson.media
        ? (
            await read(
              db.storage.from("lessons").createSignedUrl(lesson.media, 3600),
            )
          ).signedUrl
        : null,
    };
  }, lid);
  return (
    <Page title={v?.lesson.title || "Lesson"}>
      {status}
      {v && (
        <>
          <Panel>
            <Label muted>{v.lesson.module}</Label>
            <Label>{v.lesson.body}</Label>
            {v.url && v.lesson.kind === "video" && (
              <Player
                key={lid}
                lid={lid}
                url={v.url}
                start={
                  at && /^\d{1,5}$/.test(at)
                    ? Number(at)
                    : v.progress?.seconds || 0
                }
                revision={v.progress?.revision || 0}
                teacher={v.teacher}
                time={time}
              />
            )}
            {v.url && v.lesson.kind === "document" && (
              <Action
                label="Open PDF"
                onPress={() => Linking.openURL(v.url!)}
              />
            )}
            {v.lesson.kind === "quiz" ? (
              <>
                <Label>Choose one answer · Three attempts</Label>
                {v.lesson.choices?.map((choice, i) => (
                  <Action
                    key={i}
                    label={choice}
                    disabled={
                      v.teacher ||
                      v.attempts.length >= 3 ||
                      v.progress?.completed
                    }
                    onPress={async () => {
                      await read(
                        db.rpc("answer_quiz", { lid, selection: i + 1 }),
                      );
                      refresh();
                    }}
                  />
                ))}
                {v.attempts.map((a, i) => (
                  <Label key={a.id}>
                    Attempt {i + 1} · {a.passed ? "Passed" : "Incorrect"}
                  </Label>
                ))}
              </>
            ) : v.lesson.kind === "assignment" ? (
              <>
                {v.work.map((s) =>
                  v.teacher ? (
                    <Grade key={s.student} work={s} refresh={refresh} />
                  ) : (
                    <Label key={s.student}>
                      {s.body} · {s.score ?? "Awaiting review"} {s.feedback}
                    </Label>
                  ),
                )}
                {!v.teacher && !v.progress?.completed && (
                  <>
                    <Field
                      label="Your solution"
                      value={response}
                      onChangeText={write}
                      multiline
                    />
                    <Action
                      label="Submit work"
                      onPress={async () => {
                        await read(db.rpc("submit_work", { lid, response }));
                        write("");
                        refresh();
                      }}
                    />
                  </>
                )}
              </>
            ) : (
              !v.teacher &&
              !v.progress?.completed && (
                <Action
                  label="Mark complete"
                  onPress={async () => {
                    const latest = await read(
                      db
                        .from("progress")
                        .select("revision")
                        .eq("lesson", lid)
                        .eq("student", user!.id)
                        .maybeSingle(),
                    );
                    await read(
                      db.rpc("checkpoint", {
                        lid,
                        elapsed: time.current,
                        expected: latest?.revision || 0,
                        done: true,
                      }),
                    );
                    refresh();
                  }}
                />
              )
            )}
            {v.progress?.completed && <Label>✓ Completed</Label>}
          </Panel>
          <Panel>
            <Action
              label={v.marked ? "Remove bookmark" : "Bookmark lesson"}
              onPress={async () => {
                if (v.marked)
                  await read(
                    db
                      .from("bookmarks")
                      .delete()
                      .eq("lesson", lid)
                      .select()
                      .single(),
                  );
                else
                  await read(
                    db
                      .from("bookmarks")
                      .insert({ lesson: lid, seconds: time.current })
                      .select()
                      .single(),
                  );
                refresh();
              }}
            />
            <Label title>Private notes</Label>
            {v.notes.map((n) => (
              <Label key={n.id}>
                {n.seconds}s · {n.body}
              </Label>
            ))}
            <Field label="Note" value={note} onChangeText={set} multiline />
            <Action
              label="Save note"
              onPress={async () => {
                await read(
                  db
                    .from("notes")
                    .insert({ lesson: lid, seconds: time.current, body: note }),
                );
                set("");
                refresh();
              }}
            />
          </Panel>
        </>
      )}
    </Page>
  );
}
