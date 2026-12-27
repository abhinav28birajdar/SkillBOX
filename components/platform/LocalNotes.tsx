import * as fs from "expo-file-system/legacy";
import { randomUUID } from "expo-crypto";
import { useEffect, useState } from "react";
import { db, read } from "@/lib/client";
import { folder } from "./cache";
import { Action, Label, Field } from "./ui";
import { parseNote, replayNotes, type PendingNote } from "./noteQueue";
export const noteDir = (owner: string, id: string) =>
  folder(owner) + id + ".notes/";
async function pending(dir: string) {
  if (!(await fs.getInfoAsync(dir)).exists) return [];
  const list: PendingNote[] = [];
  for (const name of await fs.readDirectoryAsync(dir)) {
    if (!name.endsWith(".json")) continue;
    const note = parseNote(await fs.readAsStringAsync(dir + name));
    if (name !== note.nonce + ".json") throw Error("Invalid note filename.");
    list.push(note);
  }
  return list.sort((a, b) => a.elapsed - b.elapsed);
}
export function AddNote({
  dir,
  seconds,
}: {
  dir: string;
  seconds: () => number;
}) {
  const [text, set] = useState(""),
    [result, show] = useState("");
  return (
    <>
      <Field
        label="Private note at current time"
        value={text}
        onChangeText={set}
        multiline
        maxLength={4000}
      />
      <Action
        disabled={!text.trim()}
        label="Save on device"
        onPress={async () => {
          const note = parseNote(
            JSON.stringify({
              nonce: randomUUID(),
              elapsed: Math.floor(seconds()),
              content: text.trim(),
            }),
          );
          if (!(await fs.getInfoAsync(dir)).exists)
            await fs.makeDirectoryAsync(dir, { intermediates: false });
          const tmp = dir + note.nonce + ".tmp";
          await fs.writeAsStringAsync(tmp, JSON.stringify(note));
          await fs.moveAsync({ from: tmp, to: dir + note.nonce + ".json" });
          set((current) => (current === text ? "" : current));
          show(
            "Saved at " +
              note.elapsed +
              "s. Close playback and connect to sync before expiry or sign-out.",
          );
        }}
      />
      {!!result && <Label>{result}</Label>}
    </>
  );
}
const active = new Map<string, Promise<void>>();
export function PendingNotes({
  owner,
  id,
  online,
}: {
  owner: string;
  id: string;
  online: boolean;
}) {
  const dir = noteDir(owner, id),
    [rows, update] = useState<PendingNote[]>([]),
    [notice, show] = useState(""),
    [revision, retry] = useState(0);
  useEffect(() => {
    let live = true;
    async function go() {
      const previous = active.get(dir);
      if (previous) await previous.catch(() => undefined);
      if (!live) return;
      const items = await pending(dir);
      if (!live) return;
      update(items);
      if (!items.length) {
        show("");
        return;
      }
      if (!online) {
        show("Connect to send pending notes.");
        return;
      }
      show("Syncing notes…");
      await transfer(
        owner,
        id,
        items,
        () => live,
        (nonce) => update((old) => old.filter((n) => n.nonce !== nonce)),
      );
      if (live) show("Private notes synced.");
    }
    const job = go().catch(() => {
      if (live) show("Note sync incomplete. Check access and retry.");
    });
    active.set(dir, job);
    void job.then(() => {
      if (active.get(dir) === job) active.delete(dir);
    });
    return () => {
      live = false;
    };
  }, [dir, online, owner, id, revision]);
  return (
    <>
      {rows.map((n) => (
        <Label key={n.nonce}>
          Pending · {n.elapsed}s · {n.content}
        </Label>
      ))}
      {!!notice && <Label>{notice}</Label>}
      {online && !!notice && !notice.startsWith("Private") && (
        <Action quiet label="Retry notes" onPress={() => retry((n) => n + 1)} />
      )}
    </>
  );
}

async function transfer(
  owner: string,
  id: string,
  items: PendingNote[],
  valid: () => boolean,
  sent: (nonce: string) => void,
) {
  const dir = noteDir(owner, id);
  await replayNotes(
    items,
    async (note) => {
      if (!valid()) throw Error();
      const session = (await db.auth.getSession()).data.session;
      if (!session || session.user.id !== owner) throw Error();
      return read(
        db
          .rpc("append_note", { lid: id, ...note })
          .setHeader("Authorization", "Bearer " + session.access_token),
      );
    },
    async (note) => {
      await fs.deleteAsync(dir + note.nonce + ".json", {
        idempotent: true,
      });
      if (valid()) sent(note.nonce);
    },
  );
}
export function flushNotes(owner: string, id: string, valid: () => boolean) {
  const dir = noteDir(owner, id);
  const previous = active.get(dir);
  const job = (async () => {
    if (previous) await previous.catch(() => undefined);
    if (!valid()) return;
    const items = await pending(dir);
    if (!items.length || !valid()) return;
    const session = (await db.auth.getSession()).data.session;
    if (!session || session.user.id !== owner) return;
    const lesson = await read(
      db
        .from("lessons")
        .select("id")
        .eq("id", id)
        .eq("downloadable", true)
        .eq("kind", "video")
        .setHeader("Authorization", "Bearer " + session.access_token)
        .maybeSingle(),
    );
    if (lesson && valid())
      await transfer(owner, id, items, valid, () => undefined);
  })();
  active.set(dir, job);
  const done = () => {
    if (active.get(dir) === job) active.delete(dir);
  };
  void job.then(done, done);
  return job;
}
