import { useLocalSearchParams } from "expo-router";
import { Page, Label, Panel, useRows } from "@/components/platform/ui";
import { db, read } from "@/lib/client";
export default function Members() {
  const { circle } = useLocalSearchParams<{ circle: string }>();
  const { value, status } = useRows(
    async () =>
      JSON.parse(await read(db.rpc("group_directory", { gid: circle }))) as {
        name: string;
        founder: boolean;
      }[],
    circle,
  );
  return (
    <Page title="Group members">
      {status}
      <Label muted>Private profiles use a group-specific alias.</Label>
      {value && (
        <Panel>
          <Label title>{value.length} members</Label>
          {value.map((m, i) => (
            <Label key={i}>
              {m.name}
              {m.founder ? " · Group founder" : ""}
            </Label>
          ))}
        </Panel>
      )}
    </Page>
  );
}
