import { Policies } from "./Policies";
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { callback, providers, externalLogin } from "./signin";
import type { Provider } from "./provider";
import { useAuth } from "@/context/AuthContext";
import { Action, Label, Page, Panel, Field } from "./ui";
import { db } from "@/lib/client";
import { LoginHero } from "./LoginHero";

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
  const { intent } = useLocalSearchParams<{ intent?: string }>();
  const { pendingEmail, rememberEmail } = useAuth();
  const address = mode === "verify" || mode === "reset" ? pendingEmail : "";
  const [methods, show] = useState<Provider[]>([]);
  useEffect(() => {
    if (mode !== "login" && mode !== "signup") return;
    const task = new AbortController();
    void providers(task.signal)
      .then((list) => {
        if (!task.signal.aborted) show(list);
      })
      .catch(() => undefined);
    return () => task.abort();
  }, [mode]);
  const [email, setEmail] = useState(address || ""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [cool, setCool] = useState(
      mode === "verify" && intent === "sent" && pendingEmail ? 60 : 0,
    ),
    [sent, setSent] = useState(false),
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
      const { data, error } = await db.auth.verifyOtp({
        email: addr,
        type: "signup",
        token: code.trim(),
      });
      if (error || !data.session)
        throw error || Error("Verification did not finish. Please sign in.");
      router.replace("/");
      return;
    }
    if (mode === "forgot") {
      const { error } = await db.auth.resetPasswordForEmail(addr, {
        redirectTo: callback(),
      });
      if (error) throw error;
      rememberEmail(addr);
      router.push("/reset-password");
      return;
    }
    if (mode === "signup" && password.length < 8)
      throw Error("Use at least eight characters.");
    const { data, error } =
      mode === "signup"
        ? await db.auth.signUp({
            email: addr,
            password,
            options: {
              emailRedirectTo: callback(),
              data: {
                account_kind: intent === "teach" ? "business" : "customer",
              },
            },
          })
        : await db.auth.signInWithPassword({ email: addr, password });
    if (mode === "login" && error?.code === "email_not_confirmed") {
      rememberEmail(addr);
      setPassword("");
      router.push("/verify-email");
      return;
    }
    if (error) throw error;
    if (mode === "signup" && !data.session) {
      rememberEmail(addr);
      router.push({ pathname: "/verify-email", params: { intent: "sent" } });
    } else router.replace("/");
  }
  return (
    <Page
      title={titles[mode]}
      hero={mode === "login" ? <LoginHero /> : undefined}
    >
      <Panel>
        {mode === "login" && (
          <Label muted>One account for learning and coaching.</Label>
        )}
        {mode === "signup" && (
          <Label title>{intent === "teach" ? "Coach" : "Learner"}</Label>
        )}
        {mode === "signup" && intent === "teach" && (
          <Label>
            After verification, open Profile and select Teach on SkillBOX to
            submit your experience.
          </Label>
        )}
        {mode === "verify" && (
          <Label>
            Open the confirmation link on this device. If you opened it on
            another device, return here and sign in. Only enter a code if the
            email includes one.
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
            autoCorrect={false}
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
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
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
        {methods.map((method) => (
          <Action
            key={method}
            quiet
            label={
              method === "google"
                ? "Continue with Google"
                : "Continue with Apple"
            }
            onPress={() => externalLogin(method)}
          />
        ))}
        {mode === "login" && (
          <Action
            quiet
            label="Verify an email address"
            onPress={() => {
              rememberEmail(email.trim());
              setPassword("");
              router.push("/verify-email");
            }}
          />
        )}
        {mode === "login" && (
          <Action
            quiet
            label="Forgot password?"
            onPress={() => router.push("/forgot-password")}
          />
        )}
        {mode === "verify" && (
          <>
            <Action
              quiet
              label="I've confirmed my email · Sign in"
              onPress={() => router.replace("/login")}
            />
            {sent && (
              <Label>
                Confirmation requested. Check your inbox and spam folder.
              </Label>
            )}
            <Action
              quiet
              disabled={cool > 0}
              label={cool ? "Resend in " + cool + "s" : "Resend email"}
              onPress={async () => {
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
                  throw Error("Enter a valid email address.");
                setSent(false);
                const { error } = await db.auth.resend({
                  type: "signup",
                  email: email.trim(),
                  options: { emailRedirectTo: callback() },
                });
                if (error) throw error;
                setSent(true);
                setCool(60);
              }}
            />
          </>
        )}
        {mode === "signup" && <Policies />}
      </Panel>
    </Page>
  );
}
