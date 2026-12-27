export type Position = { seconds: number; revision: number; pending: boolean };
export function reconcile(
  local: Position,
  server: { seconds: number; revision: number },
) {
  if (!local.pending) return "server";
  if (server.revision === local.revision) return "save";
  if (
    server.revision === local.revision + 1 &&
    server.seconds === local.seconds
  )
    return "acknowledged";
  return "conflict";
}
export function validPosition(value: unknown): value is Position {
  if (!value || typeof value !== "object") return false;
  const v = value as Position;
  return (
    Number.isSafeInteger(v.seconds) &&
    v.seconds >= 0 &&
    v.seconds <= 86400 &&
    Number.isSafeInteger(v.revision) &&
    v.revision >= 0 &&
    typeof v.pending === "boolean"
  );
}
export function availableOffline(modified: number, now: number) {
  return (
    Number.isFinite(modified) && modified <= now && now - modified < 86400000
  );
}
