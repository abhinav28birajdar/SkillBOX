import { createClient } from "npm:@supabase/supabase-js@2.81.1";
import { classify, payload } from "./provider.mjs";
Deno.serve(async (req) => {
  const key = Deno.env.get("SKILLBOX_WORKER_KEY"),
    expo = Deno.env.get("EXPO_PUSH_ACCESS_TOKEN");
  if (
    req.method !== "POST" || !key || key.length < 32 ||
    req.headers.get("x-worker-key") !== key
  ) return new Response(null, { status: 403 });
  if (!expo || Deno.env.get("SKILLBOX_PUSH_ENABLED") !== "true") {
    return new Response(null, { status: 503 });
  }
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  let count = 0;
  while (count < 10) {
    const { error, data } = await admin.rpc("next_delivery");
    if (error) return new Response(null, { status: 503 });
    const job = JSON.parse(data);
    if (!job.id) break;
    let status = 0, response;
    try {
      const res = await fetch(
        "https://exp.host/--/api/v2/push/" +
          (job.ticket ? "getReceipts" : "send"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + expo,
          },
          redirect: "error",
          signal: AbortSignal.timeout(6000),
          body: JSON.stringify(payload(job)),
        },
      );
      status = res.status;
      response = await res.json();
    } catch {
      response = null;
    }
    const [outcome, receipt] = classify(job.ticket, status, response);
    const settled = await admin.rpc("delivery_result", {
      job: job.id,
      claim: job.lease,
      outcome,
      receipt,
    });
    if (settled.error) return new Response(null, { status: 503 });
    count++;
    if (status === 429 || status === 0 || status >= 500) break;
  }
  return Response.json({ processed: count });
});
