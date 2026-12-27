export function authorize(primary, proof, now) {
  if (
    !primary?.sub || primary.role !== "authenticated" ||
    proof?.role !== "authenticated" || proof.sub !== primary.sub ||
    !primary.session_id || !proof.session_id ||
    proof.session_id === primary.session_id ||
    !Array.isArray(proof.amr) ||
    !proof.amr.some((a) =>
      a.method === "password" && Number.isSafeInteger(a.timestamp) &&
      a.timestamp <= now && now - a.timestamp <= 300
    )
  ) return null;
  return primary.sub;
}
export function filesFor(owner, manifest, bucket) {
  if (
    !Array.isArray(manifest) ||
    manifest.some((f) =>
      !["avatars", "attachments"].includes(f.bucket) ||
      typeof f.path !== "string" || !f.path.startsWith(owner + "/") ||
      f.path.split("/").some((p) => !p || p === "." || p === "..") ||
      /[\\%?#]/.test(f.path)
    )
  ) throw Error("Storage review needed");
  return manifest.filter((f) => f.bucket === bucket).map((f) => f.path);
}
