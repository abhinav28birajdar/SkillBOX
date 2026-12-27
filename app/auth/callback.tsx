import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useState } from "react";
import { exchangeOnce } from "@/components/platform/signin";
import { useAuth } from "@/context/AuthContext";
import { Page, Label, Action } from "@/components/platform/ui";
import { Access } from "@/components/platform/Access";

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
    setFailed(false);
    setRecovery(undefined);
    const exchange = exchangeOnce(code);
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
      });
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
          {!session && (
            <>
              <Label>
                If you confirmed your email in a browser, try signing in. If it
                is still unconfirmed, request another email.
              </Label>
              <Action
                label="Sign in"
                onPress={() => router.replace("/login")}
              />
              <Action
                quiet
                label="Request another confirmation"
                onPress={() => router.replace("/verify-email")}
              />
            </>
          )}
          <Action label="Return" onPress={() => router.replace("/")} />
        </>
      ) : (
        <Label>Verifying your link…</Label>
      )}
    </Page>
  );
}
