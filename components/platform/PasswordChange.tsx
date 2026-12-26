import { useState } from "react";
import { db } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import { Panel, Action, Label, Field } from "./ui";
export function PasswordChange() {
  const { session } = useAuth();
  const [editing, edit] = useState(false),
    [current, old] = useState(""),
    [next, change] = useState(""),
    [repeat, confirm] = useState(""),
    [success, done] = useState(false);
  function clear() {
    old("");
    change("");
    confirm("");
    edit(false);
  }
  if (!session?.user.email) return null;
  return (
    <Panel>
      <Label title>Password</Label>
      {success && <Label>Password updated.</Label>}
      {editing ? (
        <>
          <Field
            label="Current password"
            autoComplete="current-password"
            secureTextEntry
            value={current}
            onChangeText={old}
          />
          <Field
            label="New password"
            autoComplete="new-password"
            secureTextEntry
            value={next}
            onChangeText={change}
          />
          <Field
            label="Confirm new password"
            autoComplete="new-password"
            secureTextEntry
            value={repeat}
            onChangeText={confirm}
          />
          <Action
            label="Update password"
            onPress={async () => {
              if (
                !current ||
                next.length < 8 ||
                current === next ||
                next !== repeat
              )
                throw Error(
                  "Use a different password of at least eight characters and confirm it.",
                );
              const { data, error } = await db.auth.signInWithPassword({
                email: session.user.email!,
                password: current,
              });
              if (error || data.user?.id !== session.user.id)
                throw Error("Unable to confirm your current password.");
              const result = await db.auth.updateUser({ password: next });
              if (result.error) throw result.error;
              clear();
              done(true);
            }}
          />
          <Action quiet label="Cancel" onPress={clear} />
        </>
      ) : (
        <Action
          label="Change password"
          onPress={() => {
            done(false);
            edit(true);
          }}
        />
      )}
    </Panel>
  );
}
