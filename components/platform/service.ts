export type Availability = "maintenance" | "update" | null;
export function availability(
  payload: unknown,
  installed: string,
): Availability {
  if (!payload || typeof payload !== "object") return null;
  const { maintenance, minimum } = payload as Record<string, unknown>;
  if (maintenance === true) return "maintenance";
  const version = /^\d{1,5}\.\d{1,5}\.\d{1,5}$/;
  if (
    typeof minimum !== "string" ||
    !version.test(minimum) ||
    !version.test(installed)
  )
    return null;
  const a = installed.split(".").map(Number),
    b = minimum.split(".").map(Number);
  for (let i = 0; i < 3; i++)
    if (a[i] !== b[i]) return a[i] < b[i] ? "update" : null;
  return null;
}
