export type Provider = "google" | "apple";
export function enabledProviders(settings: unknown): Provider[] {
  if (!settings || typeof settings !== "object" || !("external" in settings))
    return [];
  const flags = settings.external;
  if (!flags || typeof flags !== "object") return [];
  return (["google", "apple"] as const).filter(
    (name) => (flags as Record<string, unknown>)[name] === true,
  );
}
export function oauthCode(url: string) {
  const target = new URL(url);
  const codes = target.searchParams.getAll("code");
  if (
    target.protocol !== "skillbox:" ||
    target.host !== "auth" ||
    target.username ||
    target.password ||
    target.pathname !== "/callback" ||
    target.hash ||
    target.searchParams.has("error") ||
    codes.length !== 1 ||
    !codes[0]
  )
    throw Error("Invalid sign-in response. Please try again.");
  return codes[0];
}
