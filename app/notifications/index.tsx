import { router } from "expo-router";
import { db, read } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import { Page, Panel, Action, Label, useRows } from "@/components/platform/ui";
export default function Notifications() {
  const id = useAuth().user!.id;
  const { value, status, refresh } = useRows(
    () =>
      read(
        db
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(60),
      ),
    id,
    "notifications",
    "recipient=eq." + id,
  );
  return (
    <Page title="Notifications">
      {status}
      {value?.length === 0 && <Label>You are up to date.</Label>}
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
      {value?.map((n) => (
        <Panel key={n.id}>
          <Label muted>{new Date(n.created_at).toLocaleString()}</Label>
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
    </Page>
  );
}
