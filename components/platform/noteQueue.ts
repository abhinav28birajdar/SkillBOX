export type PendingNote = { nonce: string; elapsed: number; content: string };
export function parseNote(raw: string): PendingNote {
  const n = JSON.parse(raw);
  if (
    !n ||
    typeof n.nonce !== "string" ||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(n.nonce) ||
    typeof n.content !== "string" ||
    !n.content.trim() ||
    n.content.length > 4000 ||
    !Number.isInteger(n.elapsed) ||
    n.elapsed < 0 ||
    n.elapsed > 86400
  )
    throw Error("This local note is damaged.");
  return { nonce: n.nonce, elapsed: n.elapsed, content: n.content };
}
export async function replayNotes(
  items: PendingNote[],
  send: (item: PendingNote) => Promise<string>,
  remove: (item: PendingNote) => Promise<void>,
) {
  for (const item of items) {
    const receipt = await send(item);
    if (!receipt) throw Error("Missing note receipt.");
    await remove(item);
  }
}
