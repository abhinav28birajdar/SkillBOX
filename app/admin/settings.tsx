import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";

export default function Controls() {
  const { value, status, refresh } = useRows(
    () => read(db.from("platform_settings").select().single()),
    "settings",
  );
  return (
    <Page title="Platform settings">
      {useAuth().user?.role === "admin" ? (
        <Panel>
          {status}
          <Label>
            This affects new course publications. Current courses remain
            available.
          </Label>
          {value && (
            <Action
              label={
                value.publishing ? "Pause publishing" : "Resume publishing"
              }
              onPress={async () => {
                await read(
                  db.rpc("set_publishing", { enabled: !value.publishing }),
                );
                refresh();
              }}
            />
          )}
        </Panel>
      ) : (
        <Label>Administrator access required.</Label>
      )}
    </Page>
  );
}
