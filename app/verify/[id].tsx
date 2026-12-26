import { useLocalSearchParams } from "expo-router";
import { db, read } from "@/lib/client";
import { Page, Label, Panel, useRows } from "@/components/platform/ui";
export default function Verify() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value, status } = useRows(
    async () => ({
      result: /^[a-f0-9]{8}-([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)
        ? await read(db.rpc("verify_certificate", { credential: id }))
        : null,
    }),
    id,
  );
  return (
    <Page title="Certificate verification">
      {status}
      {value && (
        <Panel>
          <Label title>{value.result || "No matching certificate"}</Label>
          <Label muted>Only course and issue status are public.</Label>
        </Panel>
      )}
    </Page>
  );
}
