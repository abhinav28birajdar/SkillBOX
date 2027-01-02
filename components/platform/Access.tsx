import { Policies } from "./Policies";
import { useEffect, useState, useRef } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { callback, providers, externalLogin } from "./signin";
import type { Provider } from "./provider";
import { useAuth } from "@/context/AuthContext";
import { Action, Label, Page, Panel, Field } from "./ui";
import { db } from "@/lib/client";
import {
  delivery,
  deliveryError,
  normalizeCode,
  validAddress,
  validCode,
} from "./mail";
import { LoginHero } from "./LoginHero";

class FormError extends Error {}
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
    [now, tick] = useState(Date.now),
    [sent, setSent] = useState(false),
    [verified, setVerified] = useState(recovery),
    [feedback, setFeedback] = useState(""),
    [working, setWorking] = useState(false);
  const lock = useRef(false);
  const kind = mode === "forgot" || mode === "reset" ? "recovery" : "signup";
  const cool = delivery.remaining(kind, email, now);
  const requestMode = mode === "signup" || mode === "forgot";
  const throttled = requestMode && delivery.blocked(kind, email, now);
  useEffect(() => {
    if (!cool) return;
    const timer = setTimeout(() => tick(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [cool, now]);
  function requested(addr: string, accepted = true) {
    const at = Date.now();
    delivery.start(kind, addr, at, accepted);
    tick(at);
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setWorking(true);
    setFeedback("");
    setSent(false);
    try {
      await action();
    } catch (error) {
      if (error instanceof FormError) setFeedback(error.message);
      else {
        const info = deliveryError(error);
        if (info.limited && mode !== "login") requested(email, false);
        setFeedback(info.message);
      }
    } finally {
      lock.current = false;
      setWorking(false);
    }
  }
  async function resend() {
    const addr = email.trim();
    if (!validAddress(addr))
      throw new FormError("Enter a valid email address.");
    if (delivery.remaining(kind, addr)) return;
    const result =
      kind === "recovery"
        ? await db.auth.resetPasswordForEmail(addr, { redirectTo: callback() })
        : await db.auth.resend({
            type: "signup",
            email: addr,
            options: { emailRedirectTo: callback() },
          });
    if (result.error) throw result.error;
    rememberEmail(addr);
    requested(addr);
    setCode("");
    setSent(true);
  }
  async function submit() {
    const addr = email.trim();
    if (!verified && !validAddress(addr))
      throw new FormError("Enter a valid email address.");
    if (requestMode && delivery.remaining(kind, addr)) {
      if (delivery.blocked(kind, addr)) return;
      rememberEmail(addr);
      router.push(kind === "signup" ? "/verify-email" : "/reset-password");
      return;
    }
    if (mode === "login" && !password)
      throw new FormError("Enter your password.");
    if (
      !verified &&
      (mode === "reset" || mode === "verify") &&
      !validCode(code)
    )
      throw new FormError("Enter the numeric code from your email.");
    if (mode === "reset") {
      let activeRecovery = verified;
      if (password.length < 8)
        throw new FormError("Use at least eight characters.");
      if (!verified) {
        const { data, error } = await db.auth.verifyOtp({
          type: "recovery",
          email: addr,
          token: normalizeCode(code),
        });
        if (error || !data.session)
          throw error || new FormError("Recovery code expired");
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
        throw new FormError("Request a fresh recovery link.");
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;
      router.replace("/");
      return;
    }
    if (mode === "verify") {
      const { data, error } = await db.auth.verifyOtp({
        email: addr,
        type: "signup",
        token: normalizeCode(code),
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
      requested(addr);
      rememberEmail(addr);
      router.push("/reset-password");
      return;
    }
    if (mode === "signup" && password.length < 8)
      throw new FormError("Use at least eight characters.");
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
    if (error && mode === "login" && error.code === "invalid_credentials")
      throw new FormError(
        "Check your email and password or use Forgot password.",
      );
    if (error) throw error;
    if (mode === "signup" && !data.session) {
      requested(addr);
      setPassword("");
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
            Enter the newest signup code from your email. Check your spam folder
            too. If you received a link instead, open it on the device and
            browser where you signed up.
          </Label>
        )}
        {mode === "reset" && !verified && (
          <Label>
            If this address has an account, check your inbox and spam folder.
            Open the recovery link on this device or enter the latest recovery
            code.
          </Label>
        )}
        {!verified && (
          <Field
            label="Email"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            onSubmitEditing={mode === "forgot" ? () => run(submit) : undefined}
            value={email}
            editable={!working}
            maxLength={254}
            onChangeText={(v) => {
              setEmail(v);
              setCode("");
              setFeedback("");
              setSent(false);
              tick(Date.now());
            }}
          />
        )}
        {!verified && (mode === "reset" || mode === "verify") && (
          <Field
            label="Email code"
            keyboardType="number-pad"
            value={code}
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            onSubmitEditing={mode === "verify" ? () => run(submit) : undefined}
            autoCorrect={false}
            editable={!working}
            maxLength={24}
            onChangeText={(v) => {
              setCode(v);
              setFeedback("");
            }}
          />
        )}
        {!["verify", "forgot"].includes(mode) && (
          <Field
            label="Password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            secureTextEntry
            onSubmitEditing={() => run(submit)}
            value={password}
            editable={!working}
            onChangeText={(v) => {
              setPassword(v);
              setFeedback("");
            }}
          />
        )}
        <Action
          label={
            throttled
              ? "Try again in " + cool + "s"
              : requestMode && cool
                ? "Return to verification"
                : mode === "login"
                  ? "Sign in"
                  : mode === "forgot"
                    ? "Send recovery email"
                    : mode === "reset"
                      ? "Update password"
                      : "Continue"
          }
          disabled={working || throttled}
          onPress={() => run(submit)}
        />
        {!!feedback && <Label alert>{feedback}</Label>}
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
            plain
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
            plain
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
          </>
        )}
        {!verified && (mode === "verify" || mode === "reset") && (
          <>
            {sent && (
              <Label>
                Request accepted. Check your inbox and spam folder for the
                newest email.
              </Label>
            )}
            <Action
              quiet
              disabled={working || cool > 0}
              label={
                cool
                  ? "Resend in " + cool + "s"
                  : kind === "signup"
                    ? "Resend email"
                    : "Resend recovery email"
              }
              onPress={() => run(resend)}
            />
            <Label muted>
              Didn’t receive an email? Check the address above. Resend only
              works for a previous request. Never share your verification code.
            </Label>
            <Action
              plain
              label="Get help"
              onPress={() => router.push("/help")}
            />
          </>
        )}
        {mode === "signup" && <Policies />}
      </Panel>
    </Page>
  );
}
