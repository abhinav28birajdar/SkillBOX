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
  const [denied, deny] = useState<string>();
  const [error, setError] = useState("");
  const [version, retry] = useState(0);
  const refresh = useCallback(() => retry((v) => v + 1), []);
  useEffect(() => {
    if (!configured) return;
    const { data } = db.auth.onAuthStateChange((_, next) => {
      if (next || _ === "SIGNED_OUT") rememberEmail("");
      setSession(next);
      setLoading(false);
    });
    const sub =
      Platform.OS !== "web"
        ? AppState.addEventListener("change", (s) =>
            s === "active"
              ? db.auth.startAutoRefresh()
              : db.auth.stopAutoRefresh(),
          )
        : null;
    return () => {
      sub?.remove();
      data.subscription.unsubscribe();
    };
  }, []);
  const id = session?.user.id;
  useEffect(() => {
    return () => {
      if (id) void Promise.allSettled([purge(id), clearLocal(id)]);
    };
  }, [id]);
  useEffect(() => {
    let live = true;
    setError("");
    setProfile(null);
    if (id)
      read(db.from("profiles").select("*").eq("id", id).maybeSingle())
        .then((row) => {
          if (!live) return;
          if (!row || row.suspended) {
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
  }, [id, version]);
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
    loading,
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
