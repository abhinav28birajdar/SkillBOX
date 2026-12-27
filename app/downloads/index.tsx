import * as fs from "expo-file-system/legacy";
import { useEffect, useState, useRef } from "react";
import { Platform } from "react-native";
import {
  OfflineSync,
  Playback,
  removeVideo,
  savedFiles,
  seedPosition,
} from "@/components/platform/Offline";
import NetInfo from "@react-native-community/netinfo";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Page, Label, Panel, useRows } from "@/components/platform/ui";
import { folder, tasks } from "@/components/platform/cache";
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
                .eq("media", lesson.media!)
                .eq("downloadable", true)
                .single(),
            );
            if (task !== tasks.get(path)) return;
            await seedPosition(owner, lesson.id);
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
    [play, open] = useState(""),
    [confirm, ask] = useState("");
  const local = useRows(
    async () => (Platform.OS === "web" ? [] : savedFiles(owner)),
    owner,
  );
  const [epoch, invalidate] = useState(0);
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
    owner + ":" + epoch,
    "lessons",
  );
  const reload = local.refresh,
    validate = allowed.refresh;
  const [connected, connect] = useState<boolean | null>(null),
    previous = useRef<boolean | null>(null);
  useEffect(
    () =>
      NetInfo.addEventListener((n) => {
        const online =
          n.isConnected === false || n.isInternetReachable === false
            ? false
            : n.isConnected === true
              ? true
              : null;
        if (previous.current === online) return;
        previous.current = online;
        connect(online);
        if (online) invalidate((v) => v + 1);
      }),
    [],
  );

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
        void removeVideo(owner, row.id)
          .then(reload)
          .catch(() => undefined);
  }, [local.value, allowed.value, reload, owner]);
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
        Close playback to sync positions and notes. Unsynced notes are removed
        with the download, at expiry or on sign-out.
      </Label>
      {local.status}
      {local.value?.map((r) => {
        const lesson = allowed.value?.find((l) => l.id === r.id);
        if ((allowed.value && !lesson) || r.expiry <= Date.now()) return null;
        if (connected === null || (connected && !allowed.value))
          return (
            <Panel key={r.path}>
              <Label>Checking video access…</Label>
            </Panel>
          );
        return (
          <Panel key={r.path}>
            <Label title>{lesson?.title || "Video " + r.id.slice(0, 8)}</Label>
            <Label>
              {r.size} bytes · expires {new Date(r.expiry).toLocaleString()}
            </Label>
            {r.path === play ? (
              <Playback owner={owner} id={r.id} path={r.path} />
            ) : (
              <OfflineSync
                online={connected && !!lesson}
                owner={owner}
                id={r.id}
              />
            )}
            <Action
              label={play === r.path ? "Close" : "Play"}
              onPress={() => open(play === r.path ? "" : r.path)}
            />
            <Action
              quiet
              label={
                confirm === r.id
                  ? "Confirm deleting video and unsynced notes"
                  : "Delete"
              }
              onPress={async () => {
                if (confirm !== r.id) return ask(r.id);
                ask("");
                open("");
                await removeVideo(owner, r.id);
                reload();
              }}
            />
            {confirm === r.id && (
              <Action quiet label="Keep download" onPress={() => ask("")} />
            )}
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
