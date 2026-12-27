import "react-native-url-polyfill/auto";
import { createClient, processLock } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { sessionStorage } from "./sessionStorage";
import type { Database } from "@/types/skillbox";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = !!(
  url &&
  /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) &&
  key?.startsWith("sb_publishable_")
);
const native = Platform.OS !== "web";
const vault = native ? sessionStorage(SecureStore) : undefined;
// Preserve the Supabase default key used by previous installations.
const storageKey =
  url && configured
    ? "sb-" + new URL(url).hostname.split(".")[0] + "-auth-token"
    : undefined;
export async function clearUnreadableSignIn() {
  if (!storageKey) throw Error("No account storage configured.");
  const current = await db.auth.getSession().catch(() => null);
  if (current?.data.session) return;
  for (const suffix of ["-code-verifier", "-user", ""]) {
    if (vault) await vault.removeItem(storageKey + suffix);
    else window.localStorage.removeItem(storageKey + suffix);
  }
}
function connect() {
  if (!configured || !url || !key)
    throw Error("SkillBOX is missing public backend configuration");
  return createClient<Database>(url, key, {
    auth: {
      flowType: "pkce",
      lock: processLock,
      detectSessionInUrl: false,
      persistSession: true,
      autoRefreshToken: true,
      storageKey,
      storage: vault,
    },
  });
}
let instance: ReturnType<typeof connect> | undefined;
export const db = new Proxy({} as ReturnType<typeof connect>, {
  get(_, prop) {
    const client = (instance ??= connect());
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
export async function read<T>(
  request: PromiseLike<{ data: T; error: { message: string } | null }>,
) {
  const { data, error } = await request;
  if (error) throw Error(error.message);
  return data!;
}
