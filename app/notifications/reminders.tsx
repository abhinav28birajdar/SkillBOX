import {
  scheduled,
  cancelLocal,
  scheduleLocal,
} from "@/components/platform/alerts";
import { useLocalSearchParams } from "expo-router";
import { Platform, Linking } from "react-native";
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
  const { selected } = useLocalSearchParams<{ selected?: string }>();
  const permission = useRows(
    async () =>
      Platform.OS === "web"
        ? null
        : (await (await import("expo-notifications")).getPermissionsAsync())
            .granted,
    owner,
  );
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
      {permission.status}
      {permission.value === false && (
        <Action
          quiet
          label="Open device notification settings"
          onPress={() => Linking.openSettings()}
        />
      )}
      {selected && value && !value.some((r) => r.id === selected) && (
        <Label>This reminder is no longer available.</Label>
      )}
      {value?.length === 0 && <Label>No reminders yet.</Label>}
      {value
        ?.slice()
        .sort((a, b) => Number(b.id === selected) - Number(a.id === selected))
        .map((r) => (
          <Panel key={r.id}>
            {r.id === selected && <Label muted>Selected reminder</Label>}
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
                    permission.refresh();
                  }}
                />
              )}
            <Action
              quiet
              label="Remove"
              onPress={async () => {
                if (local.value?.includes(r.id)) await cancelLocal(owner, r.id);
                await read(
                  db
                    .from("reminders")
                    .delete()
                    .eq("id", r.id)
                    .select()
                    .single(),
                );
                refresh();
              }}
            />
          </Panel>
        ))}
    </Page>
  );
}
