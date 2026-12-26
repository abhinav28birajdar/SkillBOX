import { router } from "expo-router";
import { useState } from "react";
import {
  Page,
  Label,
  Panel,
  Field,
  Action,
  useRows,
} from "@/components/platform/ui";
import { db, read } from "@/lib/client";
export default function Admin() {
  const { value, status, refresh } = useRows(
    () => read(db.from("applications").select("*").eq("status", "pending")),
    "pending",
  );
  const [reason, set] = useState(""),
    [confirm, ask] = useState("");
  return (
    <Page title="Instructor applications">
      <Action
        quiet
        label="User management"
        onPress={() => router.push("/admin/users")}
      />
      <Action
        quiet
        label="Audit log"
        onPress={() => router.push("/admin/system-logs")}
      />
      <Action
        label="Support and reports"
        quiet
        onPress={() => router.push("/admin/moderation")}
      />
      {status}
      {value?.length === 0 && <Label>No pending applications.</Label>}
      {value?.map((a) => (
        <Panel key={a.student}>
          <Label>{a.student}</Label>
          <Label>{a.statement}</Label>
          <Field label="Review reason" value={reason} onChangeText={set} />
          {["approved", "rejected"].map((decision) => (
            <Action
              key={decision}
              label={
                (confirm === decision + a.student ? "Confirm " : "Mark ") +
                decision
              }
              onPress={async () => {
                if (confirm !== decision + a.student)
                  return ask(decision + a.student);
                await read(
                  db.rpc("moderate", {
                    subject_id: a.student,
                    decision,
                    explanation: reason,
                  }),
                );
                set("");
                ask("");
                refresh();
              }}
            />
          ))}
        </Panel>
      ))}
    </Page>
  );
}
