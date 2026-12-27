import { register } from "@/components/platform/push";
import { openNotice } from "@/components/platform/openNotice";
import { Erase } from "@/components/platform/Erase";
import { reminderId } from "@/components/platform/history";
import NetInfo from "@react-native-community/netinfo";
import { flushNotes } from "@/components/platform/LocalNotes";
import { OfflineLibrary, savedFiles } from "@/components/platform/Offline";
import { useRef, useEffect, useState } from "react";
import { destination } from "@/components/platform/destination";
import {
  Stack,
  router,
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
import { ActivityIndicator, Platform, AppState } from "react-native";
import { DisplayProvider } from "@/components/platform/DisplayProvider";
function Root() {
  const { user, session, loading, error, refresh, signOut, accessDenied } =
    useAuth();
  const owner = user?.username ? user.id : undefined;
  useEffect(() => {
    if (!owner || Platform.OS === "web") return;
    let live = true,
      remove: (() => void) | undefined;
    void import("expo-notifications")
      .then((api) => {
        if (!live) return;
        function handle(
          response: import("expo-notifications").NotificationResponse | null,
        ) {
          if (!live || !response) return;
          const request = response.notification.request;
          const event = request.content.data?.event;
          if (typeof event === "string") {
            api.clearLastNotificationResponse();
            void openNotice(owner!, event).catch(() => {
              if (live) router.navigate("/notifications");
            });
            return;
          }
          const id = request.content.data?.reminder;
          const selected = reminderId(owner!, request.identifier, id);
          if (!selected) return;
          api.clearLastNotificationResponse();
          router.push({
            pathname: "/notifications/reminders",
            params: { selected },
          });
        }
        const sub = api.addNotificationResponseReceivedListener(handle);
        const renew = (
          devicePushToken?: import("expo-notifications").DevicePushToken,
        ) => {
          if (live)
            void register(owner, false, devicePushToken).catch(() => undefined);
        };
        const token = api.addPushTokenListener(renew);
        const foreground = AppState.addEventListener("change", (state) => {
          if (state === "active") renew();
        });
        renew();
        remove = () => {
          sub.remove();
          token.remove();
          foreground.remove();
        };
        handle(api.getLastNotificationResponse());
      })
      .catch(() => undefined);
    return () => {
      live = false;
      remove?.();
    };
  }, [owner]);
  const [offline, change] = useState(false);
  useEffect(
    () =>
      NetInfo.addEventListener((n) =>
        change(n.isConnected === false || n.isInternetReachable === false),
      ),
    [],
  );
  useEffect(() => {
    if (!owner || offline || Platform.OS === "web") return;
    let live = true;
    const replay = async () => {
      for (const movie of await savedFiles(owner)) {
        if (!live) return;
        await flushNotes(
          owner,
          movie.id,
          () => live && movie.expiry > Date.now(),
        ).catch(() => undefined);
      }
    };
    void replay().catch(() => undefined);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void replay().catch(() => undefined);
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [owner, offline]);
  const wasOffline = useRef(false);
  useEffect(() => {
    if (wasOffline.current && !offline && error && session) refresh();
    wasOffline.current = offline;
  }, [offline, error, session, refresh]);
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
  if (
    !loading &&
    session &&
    !user &&
    !accessDenied &&
    offline &&
    Platform.OS !== "web" &&
    (session.expires_at || 0) * 1000 > Date.now()
  )
    return (
      <Page title="Offline library" back={false}>
        <Label>Only saved videos are available until you reconnect.</Label>
        <OfflineLibrary
          owner={session.user.id}
          until={session.expires_at! * 1000}
        />
        <Action label="Retry" onPress={refresh} />
        <Action quiet label="Sign out" onPress={signOut} />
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
        {accessDenied && <Erase />}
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
      <DisplayProvider>
        <AuthProvider>
          <Root />
        </AuthProvider>
      </DisplayProvider>
    </ErrorBoundary>
  );
}
