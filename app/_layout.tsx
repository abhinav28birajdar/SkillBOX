import { useRef, useEffect } from "react";
import { destination } from "@/components/platform/destination";
import {
  Stack,
  useSegments,
  Redirect,
  usePathname,
  useGlobalSearchParams,
  type Href,
} from "expo-router";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { configured } from "@/lib/client";
import { Page, Label, Action } from "@/components/platform/ui";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { ActivityIndicator } from "react-native";
function Root() {
  const { user, session, loading, error, refresh, signOut } = useAuth();
  const segment: string = useSegments()[0] || "";
  const pathname = usePathname(),
    params = useGlobalSearchParams();
  const initial = useRef(true),
    pending = useRef<Href | null>(null);
  useEffect(() => {
    if (loading) return;
    if (initial.current && !session)
      pending.current = destination(pathname, params);
    initial.current = false;
    if (
      user?.username &&
      segment &&
      ![
        "login",
        "signin",
        "welcome",
        "signup",
        "verify-email",
        "auth",
        "profile-setup",
        "(auth)",
      ].includes(segment)
    )
      pending.current = null;
  }, [pathname, params, loading, session, user?.username, segment]);
  if (!configured)
    return (
      <Page title="Service unavailable" back={false}>
        <Label>
          This installation is missing its SkillBOX connection. Contact support
          for an updated build.
        </Label>
      </Page>
    );
  if (loading || (session && !user && !error))
    return (
      <Page title="Opening SkillBOX" back={false}>
        <ActivityIndicator accessibilityLabel="Restoring your session" />
        <Label muted>Checking your account and course access…</Label>
      </Page>
    );
  if (session && error)
    return (
      <Page title="Account unavailable" back={false}>
        <Label>{error}</Label>
        <Action label="Retry" onPress={refresh} />
        <Action quiet label="Sign out" onPress={signOut} />
      </Page>
    );
  const guest = [
    "welcome",
    "login",
    "signup",
    "role-selection",
    "forgot-password",
    "verify-email",
    "signin",
    "(auth)",
  ].includes(segment);
  const callback = ["verify", "auth", "reset-password"].includes(segment);
  if (!session && !guest && !callback) return <Redirect href="/welcome" />;
  if (user?.username && pending.current && (guest || pathname === "/"))
    return <Redirect href={pending.current} />;
  if (user && guest) return <Redirect href="/" />;
  if (user && !user.username && !callback && segment !== "profile-setup")
    return <Redirect href="/profile-setup" />;
  if (
    (segment === "admin" && user?.role !== "admin") ||
    (["(creator)", "instructor", "creator", "creator-studio"].includes(
      segment,
    ) &&
      user?.role !== "teacher")
  )
    return <Redirect href="/account" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
export default function Layout() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ErrorBoundary>
  );
}
