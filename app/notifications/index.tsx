import { useState } from "react";
import { olderThan, type Cursor } from "@/components/platform/history";
import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import { Page, Panel, Action, Label, useRows } from "@/components/platform/ui";
export default function Notifications() {
  const id = useAuth().user!.id;
  const [pages, move] = useState<Cursor[]>([]),
    [unread, filter] = useState(false);
  const cursor = pages[pages.length - 1];
  const { value, status, refresh } = useRows(
    async () => {
      await read(db.rpc("collect_reminders", {}));
      let query = db
        .from("notifications")
        .select("*")
        .eq("recipient", id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(31);
      if (cursor) query = query.or(olderThan(cursor));
      if (unread) query = query.eq("seen", false);
      return read(query);
    },
    [id, unread, cursor?.id].join(":"),
    "notifications",
    "recipient=eq." + id,
  );
  return (
    <Page title="Notifications">
      <Action
        quiet
        label="Inbox settings and reminders"
        onPress={() => router.push("/settings/notifications")}
      />
      <Action
        quiet
        selected={unread}
        label={unread ? "Show all notifications" : "Show unread only"}
        onPress={() => {
          filter(!unread);
          move([]);
        }}
      />
      {cursor && (
        <Action quiet label="Latest notifications" onPress={() => move([])} />
      )}
      {status}
      {value?.length === 0 && (
        <Label>{cursor ? "No older alerts." : "You are up to date."}</Label>
      )}
      <Action
        quiet
        label="Mark all read"
        onPress={async () => {
          await read(
            db.from("notifications").update({ seen: true }).eq("recipient", id),
          );
          refresh();
        }}
      />
      {value?.slice(0, 30).map((n) => (
        <Panel key={n.id}>
          <Label muted>
            {n.seen ? "Read" : "Unread"} ·{" "}
            {new Date(n.created_at).toLocaleString()}
          </Label>
          <Action
            quiet={n.seen}
            label={n.body}
            onPress={async () => {
              await read(
                db
                  .from("notifications")
                  .update({ seen: true })
                  .eq("id", n.id)
                  .select()
                  .single(),
              );
              refresh();
              if (n.thread)
                router.push({
                  pathname: "/messages/[threadId]",
                  params: { threadId: n.thread },
                });
              else if (n.course)
                router.push({
                  pathname: "/courses/[id]",
                  params: { id: n.course },
                });
            }}
          />
        </Panel>
      ))}
      {value && value.length > 30 && (
        <Action
          label="Older notifications"
          onPress={() =>
            move([
              ...pages,
              { id: value[29].id, created_at: value[29].created_at },
            ])
          }
        />
      )}
      {cursor && (
        <Action
          quiet
          label="Newer notifications"
          onPress={() => move(pages.slice(0, -1))}
        />
      )}
    </Page>
  );
}
