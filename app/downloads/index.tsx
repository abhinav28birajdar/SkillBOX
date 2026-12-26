import * as fs from "expo-file-system/legacy";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Page, Label, Panel, useRows } from "@/components/platform/ui";
import { folder, tasks } from "@/components/platform/cache";
function Playback({ path }: { path: string }) {
  const player = useVideoPlayer(path);
  return (
    <VideoView
      player={player}
      nativeControls
      style={{ width: "100%", aspectRatio: 16 }}
    />
  );
}
function Save({
  lesson,
  owner,
  refresh,
}: {
  lesson: { id: string; title: string; media: string | null };
  owner: string;
  refresh: () => void;
}) {
  const [progress, show] = useState(""),
    [paused, pause] = useState(false);
  const path = folder(owner) + lesson.id + ".part";
  useEffect(
    () => () => {
      const task = tasks.get(path);
      tasks.delete(path);
      void task?.cancelAsync().catch(() => undefined);
    },
    [path],
  );
  return (
    <Panel>
      <Label title>{lesson.title}</Label>
      <Label>{progress}</Label>
      <Action
        label={paused ? "Resume" : "Download video"}
        onPress={async () => {
          try {
            let task = tasks.get(path);
            if (!task) {
              const { signedUrl } = await read(
                db.storage.from("lessons").createSignedUrl(lesson.media!, 1800),
              );
              if ((await db.auth.getSession()).data.session?.user.id !== owner)
                throw Error("Account changed");
              await fs.makeDirectoryAsync(folder(owner), {
                intermediates: true,
              });
              task = fs.createDownloadResumable(signedUrl, path, {}, (p) =>
                show(
                  p.totalBytesWritten +
                    " / " +
                    (p.totalBytesExpectedToWrite > 0
                      ? p.totalBytesExpectedToWrite
                      : "unknown") +
                    " bytes",
                ),
              );
              tasks.set(path, task);
            }
            pause(false);
            const result = await (paused
              ? task.resumeAsync()
              : task.downloadAsync());
            if (!result || task !== tasks.get(path)) return;
            if (result.status !== 200 && result.status !== 206) throw Error();
            await read(
              db
                .from("lessons")
                .select("id")
                .eq("id", lesson.id)
                .eq("downloadable", true)
                .single(),
            );
            if (task !== tasks.get(path)) return;
            await fs.moveAsync({
              from: path,
              to: folder(owner) + lesson.id + ".mp4",
            });
            tasks.delete(path);
            refresh();
          } catch {
            tasks.delete(path);
            pause(false);
            await fs.deleteAsync(path, { idempotent: true });
            show("");
            throw Error("Download failed. Check access and retry.");
          }
        }}
      />
      {!!progress && !paused && (
        <Action
          quiet
          label="Pause"
          onPress={async () => {
            const task = tasks.get(path);
            if (task) {
              await task.pauseAsync();
              pause(true);
            }
          }}
        />
      )}
    </Panel>
  );
}
export default function Downloads() {
  const owner = useAuth().user!.id,
    dir = folder(owner),
    [play, open] = useState("");
  const local = useRows(async () => {
    if (!fs.cacheDirectory || Platform.OS === "web") return [];
    if (!(await fs.getInfoAsync(dir)).exists) return [];
    const saved = [];
    for (const file of await fs.readDirectoryAsync(dir)) {
      const path = dir + file;
      if (!/^[0-9a-f-]{36}\.mp4$/.test(file)) {
        if (!tasks.has(path)) await fs.deleteAsync(path, { idempotent: true });
        continue;
      }
      const info = await fs.getInfoAsync(path);
      if (!info.exists) continue;
      const expiry = info.modificationTime * 1000 + 86400000;
      if (!(expiry > Date.now()))
        await fs.deleteAsync(path, { idempotent: true });
      else saved.push({ id: file.slice(0, -4), path, size: info.size, expiry });
    }
    return saved;
  }, owner);
  const allowed = useRows(
    async () => {
      if (Platform.OS === "web") return [];
      const ids = await read(
        db.from("enrollments").select("course").eq("student", owner),
      );
      return ids.length
        ? read(
            db
              .from("lessons")
              .select("id,title,media")
              .in(
                "course",
                ids.map((c) => c.course),
              )
              .eq("downloadable", true)
              .eq("kind", "video"),
          )
        : [];
    },
    owner,
    "lessons",
  );
  const reload = local.refresh,
    validate = allowed.refresh;
  useEffect(() => {
    const tick = setInterval(() => {
      reload();
      validate();
    }, 30000);
    return () => clearInterval(tick);
  }, [reload, validate]);
  useEffect(() => {
    if (!local.value || !allowed.value) return;
    for (const row of local.value)
      if (!allowed.value.some((l) => l.id === row.id))
        void fs
          .deleteAsync(row.path, { idempotent: true })
          .then(reload)
          .catch(() => undefined);
  }, [local.value, allowed.value, reload]);
  if (Platform.OS === "web")
    return (
      <Page title="Downloads">
        <Label>
          Offline video playback is available only in the mobile app. Open My
          Learning to stream your lessons.
        </Label>
      </Page>
    );
  return (
    <Page title="Downloads">
      <Label>
        Instructor-approved videos expire after 24 hours or when you sign out.
        Keep this session open for offline playback.
      </Label>
      {local.status}
      {local.value?.map((r) => {
        const lesson = allowed.value?.find((l) => l.id === r.id);
        if ((allowed.value && !lesson) || r.expiry <= Date.now()) return null;
        return (
          <Panel key={r.path}>
            <Label title>{lesson?.title || "Video " + r.id.slice(0, 8)}</Label>
            <Label>
              {r.size} bytes · expires {new Date(r.expiry).toLocaleString()}
            </Label>
            {r.path === play && <Playback path={r.path} />}
            <Action
              label={play === r.path ? "Close" : "Play"}
              onPress={() => open(play === r.path ? "" : r.path)}
            />
            <Action
              quiet
              label="Delete"
              onPress={async () => {
                open("");
                await fs.deleteAsync(r.path, { idempotent: true });
                reload();
              }}
            />
          </Panel>
        );
      })}
      {allowed.status}
      {allowed.value?.length === 0 && (
        <Label>No approved videos for your enrollments.</Label>
      )}
      {local.value &&
        allowed.value
          ?.filter((l) => !local.value?.some((r) => r.id === l.id))
          .map((l) => (
            <Save key={l.id} lesson={l} owner={owner} refresh={reload} />
          ))}
    </Page>
  );
}
