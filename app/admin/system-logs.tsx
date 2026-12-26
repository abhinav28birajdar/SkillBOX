import { db, read } from "@/lib/client";
import { Page, Panel, Label, useRows } from "@/components/platform/ui";
export default function Logs() {
  const { value, status } = useRows(
    () =>
      read(
        db
          .from("audit_log")
          .select("id,action,created_at")
          .order("id", { ascending: false })
          .limit(50),
      ),
    "audit",
  );
  return (
    <Page title="Recent admin actions">
      {status}
      {value?.length === 0 && <Label>No activity.</Label>}
      {value?.map((a) => (
        <Panel key={a.id}>
          <Label>{a.action}</Label>
          <Label muted>
            {new Date(a.created_at).toLocaleString()} · Event {a.id}
          </Label>
        </Panel>
      ))}
    </Page>
  );
}
