import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useState } from "react";
import { db } from "@/lib/client";
import { useAuth } from "@/context/AuthContext";
import { Page, Label, Action } from "@/components/platform/ui";
import { Access } from "@/components/platform/Access";

const pending = new Map<
  string,
  ReturnType<typeof db.auth.exchangeCodeForSession>
>();
export default function Callback() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { session } = useAuth();
  const [failed, setFailed] = useState(false);
  const [recovery, setRecovery] = useState<{ token: string; until: number }>();
  useEffect(() => {
    if (typeof code !== "string" || !code) {
      setFailed(true);
      return;
    }
    const exchange = pending.get(code) ?? db.auth.exchangeCodeForSession(code);
    pending.set(code, exchange);
    let live = true;
    exchange
      .then(({ data, error }) => {
        if (!live) return;
        if (error || !data.session) setFailed(true);
        else if (
          "redirectType" in data &&
          data.redirectType === "PASSWORD_RECOVERY"
        )
          setRecovery({
            token: data.session.access_token,
            until: Date.now() + 600000,
          });
        else router.replace("/");
      })
      .catch(() => {
        if (live) setFailed(true);
      })
      .finally(() => pending.delete(code));
    return () => {
      live = false;
    };
  }, [code]);
  if (recovery && session?.access_token === recovery.token)
    return <Access mode="reset" recovery={recovery} />;
  return (
    <Page title="Verify account">
      {failed || recovery ? (
        <>
          <Label>
            This link is invalid, expired or opened on another device.
          </Label>
          <Action label="Return" onPress={() => router.replace("/")} />
        </>
      ) : (
        <Label>Verifying your link…</Label>
      )}
    </Page>
  );
}
