import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { AppState, Platform } from "react-native";
import type { Session } from "@supabase/supabase-js";
import { clearLocal } from "@/components/platform/alerts";
import { unlink } from "@/components/platform/push";
import { purge } from "@/components/platform/cache";
import { db, configured, read } from "@/lib/client";
import type { Row } from "@/types/skillbox";

import { externalLogin } from "@/components/platform/signin";
function useAccount() {
  const [pendingEmail, rememberEmail] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Row<"profiles"> | null>(null);
  const [loading, setLoading] = useState(configured);
  const [restoreError, setRestoreError] = useState(false);
  const [attempt, restore] = useState(0);
  const retryRestore = useCallback(() => restore((n) => n + 1), []);
  const [denied, deny] = useState<string>();
  const [paused, pause] = useState<string>();
  const [error, setError] = useState("");
  const [version, retry] = useState(0);
  const refresh = useCallback(() => retry((v) => v + 1), []);
  useEffect(() => {
    if (!configured) return;
    let live = true,
      changed = false;
    const accept = (next: Session | null) => {
      setRestoreError(false);
      setSession(next);
      setLoading(false);
    };
    const { data } = db.auth.onAuthStateChange((event, next) => {
      // An initial null can also mean token refresh failed while offline.
      // getSession reports that error explicitly. Never let an older read
      // replace a sign-in or sign-out that happened during startup.
      if (!live || event === "INITIAL_SESSION") return;
      changed = true;
      if (next || event === "SIGNED_OUT") rememberEmail("");
      accept(next);
    });
    setLoading(true);
    void db.auth
      .getSession()
      .then(({ data, error }) => {
        if (!live || changed) return;
        if (error) throw error;
        accept(data.session);
      })
      .catch(() => {
        if (!live || changed) return;
        setRestoreError(true);
        setLoading(false);
      });
    if (Platform.OS !== "web" && AppState.currentState === "active")
      void db.auth.startAutoRefresh();
    const sub =
      Platform.OS !== "web"
        ? AppState.addEventListener("change", (s) =>
            s === "active"
              ? db.auth.startAutoRefresh()
              : db.auth.stopAutoRefresh(),
          )
        : null;
    return () => {
      live = false;
      sub?.remove();
      data.subscription.unsubscribe();
      if (Platform.OS !== "web") void db.auth.stopAutoRefresh();
    };
  }, [attempt]);
  const id = session?.user.id;
  const [factorIds, setFactors] = useState<string[]>([]);
  const hasFactor =
    session?.user.factors?.some((f) => f.status === "verified") ?? false;
  const checkAccess = useCallback(async () => {
    if (!id) return;
    const row = await read(
      db.from("profiles").select("role,suspended").eq("id", id).maybeSingle(),
    );
    if (!row || row.suspended) {
      if ((await db.auth.getSession()).data.session?.user.id === id) refresh();
      return;
    }
    setProfile((current) =>
      current?.id === id && current.role !== row.role
        ? { ...current, role: row.role }
        : current,
    );
  }, [id, refresh]);
  useEffect(() => {
    if (!id) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void checkAccess().catch(() => undefined);
    });
    return () => sub.remove();
  }, [id, checkAccess]);
  useEffect(() => {
    return () => {
      if (id) void Promise.allSettled([purge(id), clearLocal(id)]);
    };
  }, [id]);
  useEffect(() => {
    let live = true;
    setError("");
    setProfile(null);
    pause(undefined);
    setFactors([]);
    if (id)
      (async () => {
        if (hasFactor) {
          const { data, error } =
            await db.auth.mfa.getAuthenticatorAssuranceLevel();
          if (error) throw error;
          if (data.currentLevel !== "aal2" && data.nextLevel === "aal2") {
            const factors = await db.auth.mfa.listFactors();
            if (factors.error || !factors.data.totp.length)
              throw Error("Authenticator unavailable");
            if (live) setFactors(factors.data.totp.map((f) => f.id));
            return undefined;
          }
        }
        return read(db.from("profiles").select("*").eq("id", id).maybeSingle());
      })()
        .then(async (row) => {
          if (!live || row === undefined) return;
          if (!row || row.suspended) {
            const eligible = !row && (await read(db.rpc("can_resume", {})));
            if (!live) return;
            if (eligible) pause(id);
            deny(id);
            void Promise.allSettled([purge(id), clearLocal(id)]);
            setError("Account access is unavailable. Contact support.");
            return;
          }
          deny(undefined);
          setProfile(row);
        })
        .catch(() => {
          if (live)
            setError(
              "Profile unavailable. Check your connection or contact support.",
            );
        });
    return () => {
      live = false;
    };
  }, [id, version, hasFactor]);
  const user =
    profile && profile.id === id
      ? {
          ...profile,
          full_name: profile.name,
          profile_image_url: profile.avatar,
        }
      : null;
  return {
    session,
    user,
    profile: user,
    accessDenied: !!id && denied === id,
    canResume: !!id && paused === id,
    saveProfile: async (
      fields: Pick<
        Row<"profiles">,
        | "name"
        | "username"
        | "avatar"
        | "skills"
        | "bio"
        | "interests"
        | "goals"
        | "level"
      >,
    ) => {
      if (!id) throw Error("Sign in first");
      const saved = await read(
        db.from("profiles").update(fields).eq("id", id).select().single(),
      );
      setProfile((previous) => (previous?.id === saved.id ? saved : previous));
    },
    loading,
    restoreError,
    retryRestore,
    factorIds,
    checkAccess,
    error,
    refresh,
    isCreator: user?.role === "teacher",
    signOut: async () => {
      if (id) await Promise.allSettled([purge(id), clearLocal(id), unlink(id)]);
      const { error } = await db.auth.signOut({ scope: "local" });
      if (error) throw error;
    },
    signIn: async (email: string, password: string) => {
      const { error } = await db.auth.signInWithPassword({ email, password });
      return { error: error?.message };
    },
    pendingEmail,
    rememberEmail,
    signInWithGoogle: () => externalLogin("google"),
    updateProfile: async ({ skills }: { skills: string[] }) => {
      if (!id) return { error: "Sign in first" };
      const { error } = await db
        .from("profiles")
        .update({ skills: skills.join(", ") })
        .eq("id", id)
        .select()
        .single();
      if (!error) refresh();
      return { error: error?.message };
    },
  };
}
const Auth = createContext<ReturnType<typeof useAccount> | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  return <Auth.Provider value={useAccount()}>{children}</Auth.Provider>;
}
export function useAuth() {
  const state = useContext(Auth);
  if (!state) throw Error("AuthProvider missing");
  return state;
}
export const useAuthContext = useAuth;
