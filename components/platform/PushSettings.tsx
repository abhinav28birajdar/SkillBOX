import { Linking } from "react-native";
import { useState } from "react";
import { Action, Label, Field, useRows } from "./ui";
import { pushCapable, registered, register, unlink } from "./push";
import { db, read } from "@/lib/client";
import type { Row } from "@/types/skillbox";
export function PushSettings({
  owner,
  prefs,
}: {
  owner: string;
  prefs: Row<"preferences"> | null;
}) {
  const { value, status, refresh } = useRows(
    async () =>
      pushCapable
        ? {
            enabled: (
              await read(
                db.from("platform_settings").select("push_enabled").single(),
              )
            ).push_enabled,
            linked: await registered(owner),
          }
        : null,
    owner,
  );
  const [from, start] = useState(String(prefs?.quiet_start ?? 22)),
    [to, end] = useState(String(prefs?.quiet_end ?? 7)),
    [notice, show] = useState("");
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  async function hours() {
    if (![from, to].every((h) => /^([01]?\d|2[0-3])$/.test(h)))
      throw Error("Use whole hours from 0 through 23.");
    await read(
      db
        .from("preferences")
        .upsert({
          owner,
          quiet_start: Number(from),
          quiet_end: Number(to),
          timezone,
        })
        .select("owner")
        .single(),
    );
    show("Quiet hours saved.");
  }
  return (
    <>
      <Label title>Device alerts</Label>
      {status}
      {value === null || value?.enabled === false ? (
        <Label muted>
          Push delivery is unavailable. You can still use the inbox and study
          reminders.
        </Label>
      ) : (
        value?.enabled && (
          <>
            <Label>
              Quiet hours in {timezone}. Use the same hour twice to allow alerts
              throughout the day.
            </Label>
            <Field
              label="Silence from (0–23)"
              keyboardType="number-pad"
              value={from}
              onChangeText={(v) => {
                start(v);
                show("");
              }}
            />
            <Field
              label="Resume at (0–23)"
              keyboardType="number-pad"
              value={to}
              onChangeText={(v) => {
                end(v);
                show("");
              }}
            />
            <Action label="Save quiet hours" onPress={hours} />
            {!!notice && <Label>{notice}</Label>}
            {!value.linked && (
              <Action
                label="Enable alerts on this device"
                onPress={async () => {
                  await hours();
                  await read(
                    db
                      .from("preferences")
                      .upsert({ owner, push: true })
                      .select("owner")
                      .single(),
                  );
                  await register(owner, true);
                  refresh();
                }}
              />
            )}
            <Action
              quiet
              label="Device permission settings"
              onPress={() => Linking.openSettings()}
            />
          </>
        )
      )}
      {value?.linked && (
        <Action
          quiet
          label="Disable alerts on this device"
          onPress={async () => {
            await unlink(owner);
            refresh();
          }}
        />
      )}
    </>
  );
}
