import { useState } from "react";
import { db, read } from "@/lib/client";
import {
  Page,
  Panel,
  Field,
  Action,
  Label,
  useRows,
} from "@/components/platform/ui";
export default function Users() {
  const [term, set] = useState(""),
    [query, find] = useState(""),
    [reason, write] = useState(""),
    [confirm, ask] = useState("");
  const { value, status, refresh } = useRows(
    async () =>
      query
        ? read(
            db
              .from("profiles")
              .select("id,name,username,role,suspended")
              .eq("username", query),
          )
        : [],
    query,
  );
  return (
    <Page title="User management">
      <Field label="Exact username" value={term} onChangeText={set} />
      <Action
        label="Find user"
        onPress={() => {
          find(term.trim().toLowerCase());
          ask("");
          write("");
        }}
      />
      {status}
      {!!query && value?.length === 0 && <Label>No matching profile.</Label>}
      {value?.map((p) => (
        <Panel key={p.id}>
          <Label title>{p.name}</Label>
          <Label>
            @{p.username} · {p.role} · {p.suspended ? "Suspended" : "Active"}
          </Label>
          {p.role !== "admin" && (
            <>
              <Field
                label="Reason"
                value={reason}
                onChangeText={(s) => {
                  write(s);
                  ask("");
                }}
              />
              <Action
                label={
                  (confirm === p.id ? "Confirm " : "") +
                  (p.suspended ? "Restore" : "Suspend")
                }
                onPress={async () => {
                  if (reason.trim().length < 3)
                    throw Error("Give a reason for this change.");
                  if (confirm !== p.id) return ask(p.id);
                  await read(
                    db.rpc("moderate", {
                      subject_id: p.id,
                      decision: p.suspended ? "restore" : "suspend",
                      explanation: reason,
                    }),
                  );
                  ask("");
                  write("");
                  refresh();
                }}
              />
            </>
          )}
        </Panel>
      ))}
    </Page>
  );
}
