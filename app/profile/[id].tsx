import { useLocalSearchParams } from "expo-router";
import { db, read } from "@/lib/client";
import { Page, Panel, Label, useRows } from "@/components/platform/ui";
export default function PublicProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value, status } = useRows(
    () => read(db.rpc("person", { person_id: id })),
    id,
  );
  const p = value?.[0];
  return (
    <Page title="Public profile">
      {status}
      {p ? (
        <Panel>
          <Label title>{p.name}</Label>
          <Label muted>@{p.username}</Label>
          <Label>{p.bio}</Label>
          <Label>{p.skills}</Label>
        </Panel>
      ) : (
        value && <Label>This profile is private or unavailable.</Label>
      )}
    </Page>
  );
}
