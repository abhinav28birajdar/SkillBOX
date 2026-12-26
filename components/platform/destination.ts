import type { Href } from "expo-router";
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function destination(
  path: string,
  params: Record<string, string | string[] | undefined>,
): Href | null {
  const [, area, id, sub, ...tail] = path.split("/");
  if (!path.startsWith("/") || tail.length) return null;
  if (id && uuid.test(id)) {
    if (area === "lessons" && sub === "video")
      return { pathname: "/lessons/[id]/video", params: { id } };
    if (sub !== undefined) return null;
    if (area === "classes")
      return { pathname: "/classes/[id]", params: { id } };
    if (area === "courses")
      return { pathname: "/courses/[id]", params: { id } };
    if (area === "messages")
      return { pathname: "/messages/[threadId]", params: { threadId: id } };
    if (area === "profile")
      return { pathname: "/profile/[id]", params: { id } };
  }
  if (
    path === "/notifications" ||
    path === "/downloads" ||
    path === "/achievements" ||
    path === "/progress" ||
    path === "/marketplace"
  )
    return path;
  if (path === "/groups" || path === "/forums" || path === "/classes") {
    const safe: Record<string, string> = {};
    for (const k of ["course", "topic", "circle"]) {
      const v = params[k];
      if (typeof v === "string" && uuid.test(v)) safe[k] = v;
    }
    return { pathname: path, params: safe };
  }
  return null;
}
