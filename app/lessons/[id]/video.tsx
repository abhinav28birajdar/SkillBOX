import { randomUUID } from "expo-crypto";
import { AppState, Linking } from "react-native";
import { useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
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
import { Attach, Attachment } from "@/components/platform/Attachment";
import { Due } from "@/components/platform/Due";
import { Assessment } from "@/components/platform/Assessment";
import { Quiz } from "@/components/platform/Quiz";
function Player({
  url,
  lid,
  start,
  revision,
  teacher,
  time,
  complete,
}: {
  complete: { current: (() => Promise<void>) | null };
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
  const [speed, rate] = useState(1),
    [tracks, captions] = useState(player.availableSubtitleTracks || []);
  useEffect(() => {
    const sub = player.addListener("availableSubtitleTracksChange", () =>
      captions(player.availableSubtitleTracks),
    );
    return () => sub.remove();
  }, [player]);
  useEffect(() => {
    let queue = Promise.resolve(),
      last = start;
    time.current = start;
    let finished = false;
    complete.current = async () => {
      finished = true;
      await queue;
      try {
        await read(
          db.rpc("checkpoint", {
            lid,
            elapsed: time.current,
            expected: rev.current,
            done: true,
          }),
        );
      } catch (e) {
        finished = false;
        throw e;
      }
    };
    const save = () => {
      const pos = time.current;
      if (teacher || finished || pos === last) return;
      last = pos;
      queue = queue
        .then(async () => {
          await read(
            db.rpc("checkpoint", { lid, elapsed: pos, expected: rev.current }),
          );
          rev.current++;
          setError("");
        })
        .catch(() => {
          last = -1;
          setError("Progress could not sync. Reopen the lesson to reload.");
        });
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
      complete.current = null;
      clearInterval(tick);
      clock.remove();
      pause.remove();
      app.remove();
      save();
    };
  }, [player, lid, teacher, time, start, complete]);
  return (
    <>
      <VideoView
        player={player}
        nativeControls
        style={{ width: "100%", aspectRatio: 16 / 9 }}
      />
      <Action
        quiet
        label={"Speed · " + speed + "×"}
        onPress={() => {
          const next = speed >= 2 ? 0.5 : speed + 0.25;
          player.playbackRate = next;
          rate(next);
        }}
      />
      {tracks.map((t, i) => (
        <Action
          quiet
          key={i}
          label={"Captions · " + (t.label || t.language)}
          onPress={() => {
            player.subtitleTrack = t;
          }}
        />
      ))}
      {!!tracks.length && (
        <Action
          quiet
          label="Turn off captions"
          onPress={() => {
            player.subtitleTrack = null;
          }}
        />
      )}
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
      <Attachment path={work.attachment} />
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
  const [file, attach] = useState("");
  const noteRef = useRef<{
    lid: string;
    nonce: string;
    elapsed: number;
    content: string;
  } | null>(null);
  const [note, set] = useState(""),
    [response, write] = useState(""),
    time = useRef(0),
    complete = useRef<(() => Promise<void>) | null>(null);
  const {
    value: v,
    status,
    refresh,
  } = useRows(
    async () => {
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
        next: await read(
          db
            .from("lessons")
            .select("id,title")
            .eq("course", lesson.course)
            .gt("position", lesson.position)
            .order("position")
            .limit(1)
            .maybeSingle(),
        ),
        marked: await read(
          db
            .from("bookmarks")
            .select("seconds")
            .eq("lesson", lid)
            .maybeSingle(),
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
    },
    lid,
    "activity_updates",
    "owner=eq." + user!.id,
  );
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
                key={lid + ":" + v.progress?.revision + ":" + at}
                complete={complete}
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
                {v.lesson.question_count > 0 ? (
                  !v.teacher &&
                  !v.progress?.completed &&
                  v.attempts.length < 3 && (
                    <Assessment
                      key={lid + v.attempts.length}
                      lesson={v.lesson}
                      attempts={v.attempts.length}
                      refresh={refresh}
                    />
                  )
                ) : (
                  <Quiz
                    key={lid + v.attempts.length}
                    lesson={lid}
                    choices={v.lesson.choices || []}
                    refresh={refresh}
                    remaining={
                      v.teacher || v.progress?.completed
                        ? 0
                        : Math.max(0, 3 - v.attempts.length)
                    }
                  />
                )}
                {v.attempts.map((a, i) => (
                  <Label key={a.id}>
                    Attempt {i + 1} · {a.passed ? "Passed" : "Not passed"}
                    {a.correct_count != null
                      ? " · " + a.correct_count + "/" + v.lesson.question_count
                      : ""}
                    {a.expired ? " · Time expired" : ""}
                  </Label>
                ))}
              </>
            ) : v.lesson.kind === "assignment" ? (
              <>
                {v.teacher ? (
                  <Due
                    lesson={lid}
                    deadline={v.lesson.deadline}
                    refresh={refresh}
                  />
                ) : (
                  <Label>
                    {v.lesson.deadline
                      ? "Due " + new Date(v.lesson.deadline).toLocaleString()
                      : "No deadline"}
                  </Label>
                )}
                {v.work.map((s) =>
                  v.teacher ? (
                    <Grade key={s.student} work={s} refresh={refresh} />
                  ) : (
                    <Panel key={s.student}>
                      <Label>
                        {s.body} · {s.score ?? "Awaiting review"} {s.feedback}
                      </Label>
                      <Attachment path={s.attachment} />
                    </Panel>
                  ),
                )}
                {!v.teacher && !v.progress?.completed && (
                  <>
                    <Attach target={lid} path={file} select={attach} />
                    <Field
                      label="Your solution"
                      value={response}
                      onChangeText={write}
                      multiline
                    />
                    <Action
                      label="Submit work"
                      disabled={
                        (!file && !response.trim()) ||
                        !!(
                          v.lesson.deadline &&
                          Date.parse(v.lesson.deadline) < Date.now()
                        )
                      }
                      onPress={async () => {
                        if (file)
                          await read(
                            db.rpc("submit_file", {
                              lid,
                              response: response.trim() || "Attachment",
                              object_path: file,
                            }),
                          );
                        else
                          await read(db.rpc("submit_work", { lid, response }));
                        attach("");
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
                    if (v.lesson.kind === "video") {
                      if (!complete.current)
                        throw Error("Wait for playback to load.");
                      await complete.current();
                    } else
                      await read(
                        db.rpc("checkpoint", {
                          lid,
                          elapsed: time.current,
                          expected: v.progress?.revision || 0,
                          done: true,
                        }),
                      );
                    refresh();
                  }}
                />
              )
            )}
            {v.progress?.completed && <Label>✓ Completed</Label>}
            {v.next && (
              <Action
                label={"Next · " + v.next.title}
                onPress={() =>
                  router.push({
                    pathname: "/lessons/[id]/video",
                    params: { id: v.next!.id },
                  })
                }
              />
            )}
            {v.lesson.downloadable && !v.teacher && (
              <Action
                quiet
                label="Offline playback"
                onPress={() => router.push("/downloads")}
              />
            )}
            {v.teacher && v.lesson.kind === "video" && (
              <Action
                quiet
                label={
                  v.lesson.downloadable
                    ? "Revoke offline permission"
                    : "Allow offline playback"
                }
                onPress={async () => {
                  await read(
                    db.rpc("allow_download", {
                      lid,
                      enabled: !v.lesson.downloadable,
                    }),
                  );
                  refresh();
                }}
              />
            )}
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
              <Panel key={n.id}>
                <Label>
                  {n.seconds}s · {n.body}
                </Label>
                {v.lesson.kind === "video" && (
                  <Action
                    quiet
                    label="Jump to note"
                    onPress={() => router.setParams({ at: String(n.seconds) })}
                  />
                )}
                <Action
                  quiet
                  label="Delete note"
                  onPress={async () => {
                    await read(
                      db
                        .from("notes")
                        .delete()
                        .eq("id", n.id)
                        .select()
                        .single(),
                    );
                    refresh();
                  }}
                />
              </Panel>
            ))}
            <Field
              label="Note"
              value={note}
              maxLength={4000}
              onChangeText={set}
              multiline
            />
            <Action
              label="Save note"
              onPress={async () => {
                if (!note.trim()) throw Error("Enter a note first.");
                if (
                  noteRef.current?.content !== note ||
                  noteRef.current.lid !== lid
                )
                  noteRef.current = {
                    lid,
                    nonce: randomUUID(),
                    elapsed: Math.floor(time.current),
                    content: note,
                  };
                await read(db.rpc("append_note", noteRef.current));
                noteRef.current = null;
                set((old) => (old === note ? "" : old));
                refresh();
              }}
            />
          </Panel>
        </>
      )}
    </Page>
  );
}
