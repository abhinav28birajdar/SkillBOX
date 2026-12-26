import {
  scheduled,
  cancelLocal,
  scheduleLocal,
} from "@/components/platform/alerts";
import { Platform } from "react-native";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import {
  Action,
  Field,
  Label,
  Page,
  Panel,
  useRows,
} from "@/components/platform/ui";
export default function Reminders() {
  const [title, set] = useState(""),
    [minutes, delay] = useState("30");
  const owner = useAuth().user!.id;
  const local = useRows(() => scheduled(owner), owner);
  const { value, status, refresh } = useRows(
    () => read(db.from("reminders").select("*").order("due_at")),
    owner,
  );
  return (
    <Page title="Study reminders">
      <Panel>
        <Label>Due reminders appear when you open your inbox.</Label>
        <Field
          label="Reminder"
          maxLength={120}
          value={title}
          onChangeText={set}
        />
        <Field
          label="Minutes from now"
          keyboardType="number-pad"
          value={minutes}
          onChangeText={delay}
        />
        <Action
          label="Schedule"
          onPress={async () => {
            if (
              !title.trim() ||
              !/^\d+$/.test(minutes) ||
              +minutes < 1 ||
              +minutes > 525600
            )
              throw Error("Enter a title and 1 to 525600 minutes.");
            await read(
              db.from("reminders").insert({
                title,
                due_at: new Date(
                  Date.now() + Number(minutes) * 60000,
                ).toISOString(),
              }),
            );
            set("");
            refresh();
          }}
        />
      </Panel>
      {status}
      {local.status}
      {value?.length === 0 && <Label>No reminders yet.</Label>}
      {value?.map((r) => (
        <Panel key={r.id}>
          <Label title>{r.title}</Label>
          <Label>
            {new Date(r.due_at).toLocaleString()} ·{" "}
            {r.delivered ? "Processed" : "Scheduled"}
          </Label>
          {!r.booking &&
            Platform.OS !== "web" &&
            local.value &&
            Date.parse(r.due_at) > Date.now() &&
            !r.delivered && (
              <Action
                label={
                  local.value.includes(r.id)
                    ? "Cancel device alert"
                    : "Also alert on this device"
                }
                onPress={async () => {
                  if (local.value?.includes(r.id))
                    await cancelLocal(owner, r.id);
                  else await scheduleLocal(owner, r.id, r.due_at);
                  local.refresh();
                }}
              />
            )}
          <Action
            quiet
            label="Remove"
            onPress={async () => {
              if (local.value?.includes(r.id)) await cancelLocal(owner, r.id);
              await read(
                db.from("reminders").delete().eq("id", r.id).select().single(),
              );
              refresh();
            }}
          />
        </Panel>
      ))}
    </Page>
  );
}
