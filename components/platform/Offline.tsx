import { AddNote, noteDir, PendingNotes } from "./LocalNotes";
import * as fs from "expo-file-system/legacy";
import { AppState } from "react-native";
import { useEffect, useState } from "react";
import { useVideoPlayer, VideoView } from "expo-video";
import { db, read } from "@/lib/client";
import { Action, Label, Panel } from "./ui";
import { folder } from "./cache";
import {
  availableOffline,
  reconcile,
  validPosition,
  type Position,
} from "./resume";
const key = (owner: string, id: string) => folder(owner) + id + ".progress";
const writes = new Map<string, Promise<unknown>>();
function serialize<T>(file: string, fn: () => Promise<T>) {
  const job = (writes.get(file) || Promise.resolve())
    .catch(() => undefined)
    .then(fn);
  writes.set(file, job);
  const release = () => {
    if (writes.get(file) === job) writes.delete(file);
  };
  void job.then(release, release);
  return job;
}
async function position(file: string) {
  const obj: unknown = JSON.parse(await fs.readAsStringAsync(file));
  if (!validPosition(obj))
    throw Error("Saved position is invalid. Download the video again.");
  return obj;
}
async function store(file: string, obj: Position) {
  if (!validPosition(obj)) throw Error("Invalid playback position.");
  await fs.writeAsStringAsync(file, JSON.stringify(obj));
}
async function server(owner: string, id: string) {
  if ((await db.auth.getSession()).data.session?.user.id !== owner)
    throw Error("Sign in again.");
  return (
    (await read(
      db
        .from("progress")
        .select("revision,seconds")
        .eq("student", owner)
        .eq("lesson", id)
        .maybeSingle(),
    )) || { seconds: 0, revision: 0 }
  );
}
export async function seedPosition(owner: string, id: string) {
  const pos = await server(owner, id);
  return store(key(owner, id), { ...pos, pending: false });
}
export async function removeVideo(owner: string, id: string) {
  const file = key(owner, id);
  await serialize(file, async () => {
    await fs.deleteAsync(folder(owner) + id + ".mp4", { idempotent: true });
    await fs.deleteAsync(file, { idempotent: true });
    await fs.deleteAsync(noteDir(owner, id), { idempotent: true });
  });
}
export async function savedFiles(owner: string) {
  const dir = folder(owner);
  if (!fs.cacheDirectory || !(await fs.getInfoAsync(dir)).exists) return [];
  const saved = [];
  for (const name of await fs.readDirectoryAsync(dir)) {
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.mp4$/.test(name))
      continue;
    const path = dir + name,
      id = name.slice(0, -4);
    const info = await fs.getInfoAsync(path);
    if (!info.exists) continue;
    const modified = info.modificationTime * 1000;
    if (!availableOffline(modified, Date.now())) {
      await removeVideo(owner, id);
      continue;
    }
    saved.push({ id, path, expiry: modified + 86400000, size: info.size });
  }
  return saved;
}
async function sync(owner: string, id: string, discard = false) {
  const file = key(owner, id);
  return serialize(file, async () => {
    const remote = await server(owner, id);
    const local = (await fs.getInfoAsync(file)).exists
      ? await position(file)
      : null;
    const action = local && !discard ? reconcile(local, remote) : "server";
    if (action === "conflict") return false;
    if (action === "save" && local) {
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session || session.user.id !== owner)
        throw Error("Account changed.");
      await read(
        db
          .rpc("checkpoint", {
            lid: id,
            elapsed: local.seconds,
            expected: local.revision,
          })
          .setHeader("Authorization", "Bearer " + session.access_token),
      );
      await store(file, {
        ...local,
        pending: false,
        revision: remote.revision + 1,
      });
    } else await store(file, { ...remote, pending: false });
    return true;
  });
}
export function OfflineSync({
  owner,
  id,
  online,
}: {
  owner: string;
  id: string;
  online: boolean;
}) {
  const [status, show] = useState(""),
    [conflict, warn] = useState(false);
  useEffect(() => {
    if (!online) {
      show("Connect to sync playback.");
      return;
    }
    let live = true;
    sync(owner, id)
      .then((ok) => {
        if (live) {
          warn(!ok);
          show(
            ok
              ? "Playback synced"
              : "A newer save exists on another device. Your local position was kept.",
          );
        }
      })
      .catch(() => {
        if (live) show("Playback sync pending. Retry when connected.");
      });
    return () => {
      live = false;
    };
  }, [owner, id, online]);
  return (
    <>
      <PendingNotes owner={owner} id={id} online={online} />
      <Label muted>{status}</Label>
      {online && (
        <Action
          quiet
          label={
            conflict
              ? "Discard local position and use cloud save"
              : "Sync position"
          }
          onPress={async () => {
            const ok = await sync(owner, id, conflict);
            warn(!ok);
            show(
              ok
                ? "Playback synced"
                : "Newer cloud save detected. Local position kept.",
            );
          }}
        />
      )}
    </>
  );
}
function Video({
  path,
  file,
  dir,
  start,
}: {
  path: string;
  file: string;
  dir: string;
  start: number;
}) {
  const player = useVideoPlayer(path, (p) => {
    p.currentTime = start;
    p.timeUpdateEventInterval = 1;
  });
  const [notice, show] = useState("");
  useEffect(() => {
    let current = start,
      last = start;
    const save = () => {
      if (current === last) return;
      const seconds = (last = current);
      void serialize(file, async () => {
        const old = await position(file);
        await store(file, { ...old, seconds, pending: true });
      })
        .then(() =>
          show("Position saved on this device. Close playback to sync."),
        )
        .catch(() => {
          last = -1;
          show("Unable to save playback on this device.");
        });
    };
    const time = player.addListener("timeUpdate", (e) => {
      current = Math.floor(e.currentTime);
    });
    const pause = player.addListener("playingChange", (e) => {
      if (!e.isPlaying) save();
    });
    const background = AppState.addEventListener("change", (s) => {
      if (s !== "active") save();
    });
    const tick = setInterval(save, 15000);
    return () => {
      time.remove();
      pause.remove();
      background.remove();
      clearInterval(tick);
      save();
    };
  }, [player, start, file]);
  return (
    <>
      <VideoView
        player={player}
        nativeControls
        style={{ width: "100%", aspectRatio: 16 / 9 }}
      />
      <AddNote dir={dir} seconds={() => player.currentTime} />
      <Label muted>{notice}</Label>
    </>
  );
}
export function Playback({
  owner,
  id,
  path,
}: {
  owner: string;
  id: string;
  path: string;
}) {
  const file = key(owner, id),
    [start, set] = useState<number>();
  useEffect(() => {
    let live = true;
    void serialize(file, () => position(file))
      .then((p) => {
        if (live) set(p.seconds);
      })
      .catch(() => {
        if (live) set(0);
      });
    return () => {
      live = false;
    };
  }, [file]);
  return start === undefined ? (
    <Label>Opening video…</Label>
  ) : (
    <Video dir={noteDir(owner, id)} path={path} file={file} start={start} />
  );
}
export function OfflineLibrary({
  owner,
  until,
}: {
  owner: string;
  until: number;
}) {
  const [rows, update] = useState<Awaited<ReturnType<typeof savedFiles>>>([]),
    [playing, open] = useState("");
  useEffect(() => {
    let live = true;
    const load = () => {
      if (Date.now() >= until) {
        update([]);
        return;
      }
      void savedFiles(owner)
        .then((rows) => {
          if (live) update(rows);
        })
        .catch(() => {
          if (live) update([]);
        });
    };
    load();
    const tick = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(tick);
    };
  }, [owner, until]);
  return (
    <>
      {rows.map((r) => (
        <Panel key={r.id}>
          <Label>Offline video · {r.id.slice(0, 8)}</Label>
          <Label>Expires {new Date(r.expiry).toLocaleString()}</Label>
          {playing !== r.id && (
            <PendingNotes owner={owner} id={r.id} online={false} />
          )}
          {playing === r.id && (
            <Playback owner={owner} id={r.id} path={r.path} />
          )}
          <Action
            label={playing === r.id ? "Close" : "Play"}
            onPress={() => open(playing === r.id ? "" : r.id)}
          />
        </Panel>
      ))}
    </>
  );
}
