import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";

export default function Privacy() {
  const user = useAuth().user!;
  const { value, status, refresh } = useRows(
    async () => ({
      profile: await read(
        db
          .from("profiles")
          .select("visible,username")
          .eq("id", user.id)
          .single(),
      ),
      prefs: await read(db.from("preferences").select("ranked").maybeSingle()),
    }),
    user.id,
  );
  return (
    <Page title="Privacy">
      {status}
      {value && (
        <>
          <Panel>
            <Label title>Profile visibility</Label>
            <Label>
              Signed-in members with your profile link can see your name, photo,
              bio and skills when public.
            </Label>
            <Action
              label={
                value.profile.visible
                  ? "Make profile private"
                  : "Make profile public"
              }
              onPress={async () => {
                await read(
                  db
                    .from("profiles")
                    .update({ visible: !value.profile.visible })
                    .eq("id", user.id)
                    .select()
                    .single(),
                );
                refresh();
              }}
            />
          </Panel>
          <Panel>
            <Label title>Leaderboard</Label>
            <Label>
              Opting in shares your username and XP independently of your
              profile visibility. Set a username in Account first.
            </Label>
            <Action
              label={
                value.prefs?.ranked
                  ? "Leave leaderboard"
                  : "Share username and XP"
              }
              disabled={!value.profile.username && !value.prefs?.ranked}
              onPress={async () => {
                await read(
                  db
                    .from("preferences")
                    .upsert({ owner: user.id, ranked: !value.prefs?.ranked }),
                );
                refresh();
              }}
            />
          </Panel>
        </>
      )}
    </Page>
  );
}
