import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";
export default function Rankings() {
  const { value, status } = useRows(
    () => read(db.rpc("standings", {})),
    useAuth().user!.id,
  );
  return (
    <Page title="Top 100 learners">
      <Action
        label="Leaderboard privacy"
        onPress={() => router.push("/settings/privacy")}
      />
      {status}
      {value?.length === 0 && (
        <Label>No learners have shared their XP yet.</Label>
      )}
      {value?.map((r, i) => (
        <Panel key={r.handle}>
          <Label>
            {i + 1}. @{r.handle} · {r.points} XP
          </Label>
        </Panel>
      ))}
    </Page>
  );
}
