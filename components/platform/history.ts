export type Cursor = { created_at: string; id: string };
export function olderThan(item: Cursor) {
  if (
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(item.id) ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(
      item.created_at,
    ) ||
    !Number.isFinite(Date.parse(item.created_at))
  )
    throw Error("Unable to load this history page.");
  return (
    "created_at.lt." +
    item.created_at +
    ",and(created_at.eq." +
    item.created_at +
    ",id.lt." +
    item.id +
    ")"
  );
}
export function reminderId(owner: string, identifier: string, id: unknown) {
  return typeof id === "string" &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id) &&
    identifier === "study-" + owner + "-" + id
    ? id
    : null;
}
export function eventId(id: unknown) {
  return typeof id === "string" &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)
    ? id
    : null;
}
