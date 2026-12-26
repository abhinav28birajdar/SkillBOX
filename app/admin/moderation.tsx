import { useState } from "react";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Label,
  Field,
  Action,
  useRows,
} from "@/components/platform/ui";
export default function Queue() {
  const { value, status, refresh } = useRows(
    () =>
      read(
        db
          .from("tickets")
          .select("*")
          .eq("status", "open")
          .order("created_at")
          .limit(50),
      ),
    "queue",
  );
  const [reason, set] = useState(""),
    [confirmation, confirm] = useState("");
  return (
    <Page title="Support and reports">
      {status}
      {value?.length === 0 && <Label>No open requests.</Label>}
      {value?.map((t) => (
        <Panel key={t.id}>
          <Label title>{t.category}</Label>
          <Label>{t.body}</Label>
          <Label muted>{t.id}</Label>
          <Field
            label="Decision reason"
            value={reason}
            onChangeText={(s) => {
              set(s);
              confirm("");
            }}
          />
          {["resolved", "dismissed"].map((resolution) => (
            <Action
              key={resolution}
              label={
                (confirmation === resolution + t.id ? "Confirm " : "Mark ") +
                resolution
              }
              onPress={async () => {
                if (reason.trim().length < 3)
                  throw Error("Explain the decision first.");
                if (confirmation !== resolution + t.id)
                  return confirm(resolution + t.id);
                await read(
                  db.rpc("handle_ticket", {
                    ticket: t.id,
                    resolution,
                    explanation: reason,
                  }),
                );
                confirm("");
                set("");
                refresh();
              }}
            />
          ))}
        </Panel>
      ))}
    </Page>
  );
}
