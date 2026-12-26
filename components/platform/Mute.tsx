import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Panel, useRows } from "@/components/platform/ui";
export function Mute({ thread }: { thread: string }) {
  const owner = useAuth().user!.id;
  const { value, status, refresh } = useRows(
    () =>
      read(
        db.from("thread_settings").select().eq("thread", thread).maybeSingle(),
      ),
    thread,
  );
  return (
    <Panel>
      {status}
      {value !== undefined &&
        (["muted", "blocked"] as const).map((k) => (
          <Action
            quiet
            key={k}
            label={
              k === "blocked"
                ? value?.blocked
                  ? "Unblock conversation"
                  : "Block both directions"
                : value?.muted
                  ? "Unmute alerts"
                  : "Mute alerts"
            }
            onPress={async () => {
              await read(
                db
                  .from("thread_settings")
                  .upsert({ owner, thread, [k]: !value?.[k] }),
              );
              refresh();
            }}
          />
        ))}
    </Panel>
  );
}
