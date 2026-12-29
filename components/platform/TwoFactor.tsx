import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/client";
import { Page, Panel, Action, Field, Label } from "./ui";
export function FactorCode({ id, done }: { id: string; done: () => void }) {
  const [code, write] = useState("");
  return (
    <>
      <Field
        label="Authenticator code"
        value={code}
        keyboardType="number-pad"
        maxLength={6}
        onChangeText={write}
        autoComplete="one-time-code"
      />
      <Action
        label="Verify code"
        onPress={async () => {
          if (!/^\d{6}$/.test(code))
            throw Error("Enter the six digits from your authenticator.");
          const { error } = await db.auth.mfa.challengeAndVerify({
            factorId: id,
            code,
          });
          write("");
          if (error) throw error;
          done();
        }}
      />
    </>
  );
}
export function TwoFactor({ ids }: { ids: string[] }) {
  const { signOut, refresh } = useAuth();
  return (
    <Page title="Verify it’s you" back={false}>
      <Label>Use your authenticator app to finish signing in.</Label>
      {ids.map((id, i) => (
        <Panel key={id}>
          {ids.length > 1 && <Label>Authenticator {i + 1}</Label>}
          <FactorCode id={id} done={refresh} />
        </Panel>
      ))}
      <Action quiet label="Sign out" onPress={signOut} />
    </Page>
  );
}
