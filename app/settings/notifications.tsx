import { PushSettings } from "@/components/platform/PushSettings";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";
export default function Settings() {
  const id = useAuth().user!.id;
  const { value, status, refresh } = useRows(
    () => read(db.from("preferences").select("*").maybeSingle()),
    id,
  );
  return (
    <Page title="Inbox settings">
      {status}
      {value !== undefined && (
        <Panel>
          {(["messages", "learning", "classes"] as const).map((k) => (
            <Action
              key={k}
              label={
                ((value?.[k] ?? true) ? "Turn off " : "Turn on ") +
                (k === "messages"
                  ? "message alerts"
                  : k === "classes"
                    ? "class alerts"
                    : "course updates")
              }
              onPress={async () => {
                await read(
                  db
                    .from("preferences")
                    .upsert({ owner: id, [k]: !(value?.[k] ?? true) }),
                );
                refresh();
              }}
            />
          ))}
          <Label muted>These settings apply to new inbox alerts.</Label>
          <PushSettings owner={id} prefs={value} />
          <Action
            quiet
            label="Study reminders"
            onPress={() => router.push("/notifications/reminders")}
          />
        </Panel>
      )}
    </Page>
  );
}
