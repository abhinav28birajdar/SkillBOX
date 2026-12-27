import { handler } from "./handler.ts";
Deno.test("Disabled and unconfirmed requests cannot reach any database or Auth service", async () => {
  const key = "SKILLBOX_ERASURE_POLICY";
  const saved = Deno.env.get(key);
  async function check(method: string, status: number, body?: unknown) {
    const req = new Request("https://test.invalid/delete-account", {
      method,
      headers: body ? { Authorization: "Bearer invalid" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const response = await handler(req);
    if (
      response.status !== status ||
      response.headers.get("cache-control") !== "no-store"
    ) throw Error("Unexpected deletion response " + response.status);
    await response.text();
  }
  try {
    Deno.env.delete(key);
    await check("OPTIONS", 200);
    await check("GET", 405);
    await check("POST", 503, { confirmation: "DELETE", proof: "not-verified" });
    Deno.env.set(key, "learner-v1");
    await check("POST", 401);
    await check("POST", 400, { confirmation: "CANCEL", proof: "not-verified" });
    await check("POST", 400, { confirmation: "DELETE" });
  } finally {
    if (saved === undefined) Deno.env.delete(key);
    else Deno.env.set(key, saved);
  }
});
