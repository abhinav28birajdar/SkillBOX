import { Erase } from "@/components/platform/Erase";
import { PasswordChange } from "@/components/platform/PasswordChange";
import { useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { db, read } from "@/lib/client";
import { Action, Label, Page, Panel, useRows } from "@/components/platform/ui";

export default function Privacy() {
  const { user: account, signOut, refresh: reload } = useAuth();
  const user = account!;
  const [pausing, setPausing] = useState(false);
  const [confirm, ask] = useState(false),
    [message, show] = useState("");
  const deletion =
    "Account deletion request. Verify my identity and contact me before removing any data.";
  const { value, status, refresh } = useRows(
    async () => ({
      profile: await read(
        db
          .from("profiles")
          .select("visible,username")
          .eq("id", user.id)
          .single(),
      ),
      request: await read(
        db
          .from("tickets")
          .select("id")
          .eq("author", user.id)
          .eq("body", deletion)
          .eq("status", "open")
          .limit(1)
          .maybeSingle(),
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
          <Panel>
            <Label title>Account security</Label>
            <Label>
              Signing out elsewhere revokes refresh tokens on other devices.
              Existing access tokens remain valid until they expire.
            </Label>
            <Action
              label="Sign out other devices"
              onPress={async () => {
                const { error } = await db.auth.signOut({ scope: "others" });
                if (error) throw error;
                show("Other sessions can no longer refresh.");
              }}
            />
            {!!message && <Label>{message}</Label>}
          </Panel>
          <PasswordChange />
          {user.role === "student" && (
            <Panel>
              <Label title>Deactivate temporarily</Label>
              <Label>
                Pause your account and sign out. Your courses, progress and
                previous contributions stay saved. Your profile, leaderboard
                entry and push notifications turn off. Sign in again to resume.
              </Label>
              {pausing && (
                <Label>
                  Sync any offline work first. Downloads and unsynced changes on
                  this device will be cleared when you sign out.
                </Label>
              )}
              <Action
                quiet
                label={
                  pausing ? "Confirm pause and sign out" : "Pause my account"
                }
                onPress={async () => {
                  if (!pausing) {
                    setPausing(true);
                    return;
                  }
                  await read(db.rpc("pause_account", {}));
                  try {
                    await signOut();
                  } catch {
                    reload();
                  }
                }}
              />
              {pausing && (
                <Action
                  quiet
                  label="Keep account active"
                  onPress={() => setPausing(false)}
                />
              )}
            </Panel>
          )}
          <Panel>
            <Label title>Account deletion</Label>
            {user.role === "student" && <Erase />}
            <Label>
              Manual requests go to support for identity and retention review.
              Your account stays active during review.
            </Label>
            {value.request ? (
              <>
                <Label>Open request · {value.request.id}</Label>
                <Action
                  label="Track request"
                  onPress={() => router.push("/support")}
                />
              </>
            ) : (
              <>
                <Action
                  label={
                    confirm
                      ? "Confirm support request"
                      : "Request account deletion"
                  }
                  onPress={async () => {
                    if (!confirm) {
                      ask(true);
                      return;
                    }
                    await read(
                      db
                        .from("tickets")
                        .insert({ category: "support", body: deletion })
                        .select()
                        .single(),
                    );
                    ask(false);
                    refresh();
                  }}
                />
                {confirm && (
                  <Action quiet label="Cancel" onPress={() => ask(false)} />
                )}
              </>
            )}
          </Panel>
        </>
      )}
    </Page>
  );
}
