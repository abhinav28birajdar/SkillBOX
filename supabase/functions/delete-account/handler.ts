import { createClient } from "npm:@supabase/supabase-js@2.81.1";
import { authorize, filesFor } from "./guard.mjs";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (status: number, result: string) =>
  Response.json({ result }, { headers, status });
export async function handler(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply(405, "POST required");
  if (Deno.env.get("SKILLBOX_ERASURE_POLICY") !== "learner-v1") {
    return reply(503, "Manual review required");
  }
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return reply(401, "Sign in again");
  try {
    const body = await req.json();
    if (body?.confirmation !== "DELETE" || typeof body.proof !== "string") {
      return reply(400, "Confirm deletion");
    }
    const base = Deno.env.get("SUPABASE_URL")!;
    const options = {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    };
    const identity = createClient(
      base,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      options,
    );
    async function verified(token: string) {
      const { data, error } = await identity.auth.getUser(token);
      if (error || !data.user?.email_confirmed_at) return null;
      const claims = await identity.auth.getClaims(token);
      if (claims.error || claims.data?.claims.sub !== data.user.id) return null;
      return claims.data.claims;
    }
    const owner = authorize(
      await verified(auth.slice(7)),
      await verified(body.proof),
      Math.floor(Date.now() / 1000),
    );
    if (!owner) return reply(403, "Fresh password confirmation required");
    const admin = createClient(
      base,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      options,
    );
    for (let page = 0; page < 50; page++) {
      const { data, error } = await admin.rpc("prepare_erasure", {
        subject_id: owner,
      });
      if (error) return reply(409, "Manual review required");
      const files = JSON.parse(data);
      if (Array.isArray(files) && files.length === 0) {
        const result = await admin.auth.admin.deleteUser(owner, false);
        if (result.error) return reply(503, "Deletion incomplete");
        return reply(200, "deleted");
      }
      for (const bucket of ["avatars", "attachments"]) {
        const names = filesFor(owner, files, bucket);
        if (!names.length) continue;
        const removed = await admin.storage.from(bucket).remove(names);
        if (removed.error || !removed.data?.length) {
          return reply(503, "Storage cleanup incomplete");
        }
      }
    }
    return reply(503, "Retry cleanup");
  } catch {
    return reply(503, "Unable to verify deletion");
  }
}
