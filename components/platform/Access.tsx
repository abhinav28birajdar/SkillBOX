import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Platform } from "react-native";
import { Action, Label, Page, Panel, Field } from "./ui";
import { db } from "@/lib/client";
const callback = () =>
  Platform.OS === "web"
    ? window.location.origin + "/auth/callback"
    : "skillbox://auth/callback";
const titles = {
  login: "Welcome back",
  signup: "Create your account",
  verify: "Verify your email",
  forgot: "Recover your account",
  reset: "Choose a password",
};
export function Access({
  mode,
  recovery,
}: {
  mode: keyof typeof titles;
  recovery?: { token: string; until: number };
}) {
  const { address: raw, intent } = useLocalSearchParams<{
    address?: string;
    intent?: string;
  }>();
  const address = typeof raw === "string" ? raw : "";
  const [email, setEmail] = useState(address || ""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [cool, setCool] = useState(0),
    [verified, setVerified] = useState(recovery);
  useEffect(() => {
    if (!cool) return;
    const t = setTimeout(() => setCool(cool - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);
  async function submit() {
    const addr = email.trim();
    if (!verified && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr))
      throw Error("Enter a valid email address.");
    if (mode === "login" && !password) throw Error("Enter your password.");
    if (
      !verified &&
      (mode === "reset" || mode === "verify") &&
      !/^\d{6,10}$/.test(code.trim())
    )
      throw Error("Enter the numeric code from your email.");
    if (mode === "reset") {
      let activeRecovery = verified;
      if (password.length < 8) throw Error("Use at least eight characters.");
      if (!verified) {
        const { data, error } = await db.auth.verifyOtp({
          type: "recovery",
          email: addr,
          token: code.trim(),
        });
        if (error || !data.session)
          throw error || Error("Recovery code expired");
        activeRecovery = {
          token: data.session.access_token,
          until: Date.now() + 600000,
        };
        setVerified(activeRecovery);
      }
      if (
        !activeRecovery ||
        Date.now() > activeRecovery.until ||
        (await db.auth.getSession()).data.session?.access_token !==
          activeRecovery.token
      )
        throw Error("Request a fresh recovery link.");
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;
      router.replace("/");
      return;
    }
    if (mode === "verify") {
      const { error } = await db.auth.verifyOtp({
        email: addr,
        type: "signup",
        token: code.trim(),
      });
      if (error) throw error;
      router.replace("/");
      return;
    }
    if (mode === "forgot") {
      const { error } = await db.auth.resetPasswordForEmail(addr, {
        redirectTo: callback(),
      });
      if (error) throw error;
      router.push({ pathname: "/reset-password", params: { address: addr } });
      return;
    }
    if (mode === "signup" && password.length < 8)
      throw Error("Use at least eight characters.");
    const { error } =
      mode === "signup"
        ? await db.auth.signUp({
            email: addr,
            password,
            options: { emailRedirectTo: callback() },
          })
        : await db.auth.signInWithPassword({ email: addr, password });
    if (error) throw error;
    if (mode === "signup")
      router.push({ pathname: "/verify-email", params: { address: addr } });
    else router.replace("/");
  }
  return (
    <Page title={titles[mode]}>
      <Panel>
        {mode === "signup" && intent === "teach" && (
          <Label>
            After verification, open Profile and select Teach on SkillBOX to
            submit your experience.
          </Label>
        )}
        {mode === "verify" && (
          <Label>
            Open the email link on this device or enter your sign-up code.
          </Label>
        )}
        {mode === "reset" && !verified && (
          <Label>
            Open your recovery link on this device or enter a recovery code if
            provided.
          </Label>
        )}
        {!verified && (
          <Field
            label="Email"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        )}
        {!verified && (mode === "reset" || mode === "verify") && (
          <Field
            label="Email code"
            keyboardType="number-pad"
            value={code}
            onChangeText={setCode}
          />
        )}
        {!["verify", "forgot"].includes(mode) && (
          <Field
            label="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        )}
        <Action
          label={
            mode === "login"
              ? "Sign in"
              : mode === "forgot"
                ? "Send recovery email"
                : mode === "reset"
                  ? "Update password"
                  : "Continue"
          }
          onPress={submit}
        />
        {mode === "login" && (
          <Action
            quiet
            label="Forgot password?"
            onPress={() => router.push("/forgot-password")}
          />
        )}
        {mode === "verify" && (
          <Action
            quiet
            disabled={cool > 0}
            label={cool ? "Resend in " + cool + "s" : "Resend email"}
            onPress={async () => {
              const { error } = await db.auth.resend({
                type: "signup",
                email: email.trim(),
                options: { emailRedirectTo: callback() },
              });
              if (error) throw error;
              setCool(60);
            }}
          />
        )}
      </Panel>
    </Page>
  );
}
