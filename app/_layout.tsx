import "@/components/platform/focus.css";
import { register } from "@/components/platform/push";
import { useAvailability } from "@/components/platform/Availability";
import { TwoFactor } from "@/components/platform/TwoFactor";
import { openNotice } from "@/components/platform/openNotice";
import { Erase } from "@/components/platform/Erase";
import { reminderId, eventId } from "@/components/platform/history";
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
import { db, configured, clearUnreadableSignIn, read } from "@/lib/client";
import { Page, Label, Action, Skeleton } from "@/components/platform/ui";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { Platform, AppState } from "react-native";
import { DisplayProvider } from "@/components/platform/DisplayProvider";
function Root() {
  const {
    user,
    session,
    loading,
    error,
    refresh,
    signOut,
    accessDenied,
    canResume,
    restoreError,
    retryRestore,
    factorIds,
  } = useAuth();
  const owner = user?.username ? user.id : undefined;
  const [confirmReset, askReset] = useState(false);
  useEffect(() => {
    if (!restoreError) askReset(false);
  }, [restoreError]);
  useEffect(() => {
    if (!owner || Platform.OS === "web") return;
    let live = true,
      remove: (() => void) | undefined;
    void import("expo-notifications")
      .then((api) => {
        if (!live) return;
        let handled: string | undefined;
        api.setNotificationHandler({
          handleNotification: async ({ request }) => {
            const data = request.content.data;
            const event = eventId(data?.event);
            let show = !!reminderId(owner, request.identifier, data?.reminder);
            if (event) {
              try {
                const result = await db
                  .from("notifications")
                  .select("id")
                  .eq("recipient", owner)
                  .eq("id", event)
                  .eq("seen", false)
                  .maybeSingle();
                show = !!result.data;
              } catch {
                show = false;
              }
            }
            return {
              shouldShowBanner: live && show,
              shouldShowList: live && show,
              shouldPlaySound: false,
              shouldSetBadge: false,
            };
          },
        });
        function handle(
          response: import("expo-notifications").NotificationResponse | null,
        ) {
          if (!live || !response) return;
          const request = response.notification.request;
          if (handled === request.identifier) return;
          handled = request.identifier;
          const event = eventId(request.content.data?.event);
          if (event) {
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
          api.setNotificationHandler(null);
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
  const unavailable = useAvailability(offline);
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
    if (wasOffline.current && !offline) {
      if (restoreError) retryRestore();
      else if (error && session) refresh();
    }
    wasOffline.current = offline;
  }, [offline, error, session, refresh, restoreError, retryRestore]);
  const segment: string = useSegments()[0] || "";
  const pathname = usePathname(),
    params = useGlobalSearchParams();
  const initial = useRef(true),
    pending = useRef<Href | null>(null);
  useEffect(() => {
    if (loading || restoreError) return;
    if (initial.current && !session)
      pending.current = destination(pathname, params);
    if (!session && pathname === "/login" && typeof params.course === "string")
      pending.current = destination("/courses/" + params.course, {});
    if (!session && pathname === "/login" && params.support === "yes")
      pending.current = "/support";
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
  }, [
    pathname,
    params,
    loading,
    session,
    user?.username,
    segment,
    restoreError,
  ]);
  if (!configured)
    return (
      <Page title="Service unavailable" back={false}>
        <Label>
          This installation is missing its SkillBOX connection. Contact support
          for an updated build.
        </Label>
      </Page>
    );
  if (unavailable && segment !== "auth" && segment !== "reset-password")
    return unavailable;
  if (session && factorIds.length) return <TwoFactor ids={factorIds} />;
  if (!loading && restoreError)
    return (
      <Page title="Couldn’t restore your session" back={false}>
        <Label>
          Check your connection and unlock your device, then try again. Your
          saved sign-in has not been cleared.
        </Label>
        <Action label="Retry" onPress={retryRestore} />
        {confirmReset && (
          <Label>
            This will remove the saved login and pending verification link from
            this device. Your account will remain on SkillBOX.
          </Label>
        )}
        <Action
          quiet
          label={
            confirmReset ? "Confirm and sign in again" : "Clear saved login"
          }
          onPress={async () => {
            if (!confirmReset) {
              askReset(true);
              return;
            }
            await clearUnreadableSignIn();
            retryRestore();
          }}
        />
        {confirmReset && (
          <Action quiet label="Cancel" onPress={() => askReset(false)} />
        )}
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
  // Keep a PKCE exchange or recovery form mounted across SIGNED_IN.
  if (
    loading ||
    (session &&
      !user &&
      !error &&
      segment !== "auth" &&
      segment !== "reset-password")
  )
    return (
      <Page title="Opening SkillBOX" back={false}>
        <Skeleton />
        <Label muted>Checking your account and course access…</Label>
      </Page>
    );
  if (session && accessDenied && canResume)
    return (
      <Page title="Account paused" back={false}>
        <Label>
          Your classes and progress are saved. Resume to use SkillBOX. Your
          profile, leaderboard entry and push notifications will stay private
          until you enable them again.
        </Label>
        <Action
          label="Resume my account"
          onPress={async () => {
            await read(db.rpc("resume_account", {}));
            refresh();
          }}
        />
        <Action quiet label="Stay paused and sign out" onPress={signOut} />
      </Page>
    );
  if (session && error)
    return (
      <Page
        title={accessDenied ? "Account unavailable" : "Connection problem"}
        back={false}
      >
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
  const publicPage = ["/help", "/settings/about", "/browse"].includes(pathname);
  if (!session && !guest && !callback && !publicPage)
    return <Redirect href="/welcome" />;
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
    return (
      <Page title="Access restricted" back={false}>
        <Label>
          This area requires a different account role. You can check your
          teaching application in Profile.
        </Label>
        <Action
          label="Go to Profile"
          onPress={() => router.replace("/account")}
        />
        <Action
          quiet
          label="Return home"
          onPress={() => router.replace("/home")}
        />
      </Page>
    );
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
