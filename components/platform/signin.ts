import * as Browser from "expo-web-browser";
import { Platform } from "react-native";
import { db } from "@/lib/client";
import { enabledProviders, oauthCode, type Provider } from "./provider";
export const callback = () =>
  Platform.OS === "web"
    ? window.location.origin + "/auth/callback"
    : "skillbox://auth/callback";
export async function providers(signal?: AbortSignal) {
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) return [];
  const res = await fetch(
    process.env.EXPO_PUBLIC_SUPABASE_URL + "/auth/v1/settings",
    { headers: { apikey: key }, signal },
  );
  if (!res.ok) return [];
  return enabledProviders(await res.json());
}
const pending = new Map<
  string,
  ReturnType<typeof db.auth.exchangeCodeForSession>
>();
export function exchangeOnce(code: string) {
  const existing = pending.get(code);
  if (existing) return existing;
  const request = db.auth
    .exchangeCodeForSession(code)
    .finally(() => pending.delete(code));
  pending.set(code, request);
  return request;
}
let busy = false;
export async function externalLogin(provider: Provider) {
  if (busy) throw Error("A sign-in request is already open.");
  busy = true;
  try {
    if (!(await providers()).includes(provider))
      throw Error("This sign-in provider is unavailable.");
    const { data, error } = await db.auth.signInWithOAuth({
      provider,
      options: { redirectTo: callback(), skipBrowserRedirect: true },
    });
    if (error) throw error;
    const url = new URL(data.url);
    if (
      url.origin !== process.env.EXPO_PUBLIC_SUPABASE_URL ||
      url.pathname !== "/auth/v1/authorize"
    )
      throw Error("Unrecognized sign-in service.");
    if (Platform.OS === "web") {
      window.location.assign(url.href);
      return;
    }
    const result = await Browser.openAuthSessionAsync(url.href, callback());
    if (result.type !== "success") return;
    const exchange = await exchangeOnce(oauthCode(result.url));
    if (exchange.error) throw exchange.error;
  } finally {
    busy = false;
  }
}
