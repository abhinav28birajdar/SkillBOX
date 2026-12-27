import { checkLearners } from "./learner-boundary.mjs";
const base = "https://stvxrheakkrnytwpdpht.supabase.co";
const apikey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const tokens = [
  process.env.SKILLBOX_LEARNER_A_TOKEN,
  process.env.SKILLBOX_LEARNER_B_TOKEN,
];
if (
  process.env.EXPO_PUBLIC_SUPABASE_URL !== base ||
  !apikey?.startsWith("sb_publishable_") ||
  tokens.some((t) => !t) ||
  tokens[0] === tokens[1]
)
  throw Error(
    "Supply public project settings and two distinct short-lived learner access tokens.",
  );
async function get(i, path) {
  const r = await fetch(base + path, {
    headers: { apikey, Authorization: "Bearer " + tokens[i] },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (r.status !== 200)
    throw Error("Learner " + (i + 1) + " request failed with HTTP " + r.status);
  return r.json();
}
const users = await Promise.all(
  tokens.map(async (_, i) => {
    const user = await get(i, "/auth/v1/user");
    if (!user.email_confirmed_at || user.role !== "authenticated" || !user.id)
      throw Error("Verified email learner required");
    return user.id;
  }),
);
await checkLearners(users, (i, table, column, owner) => {
  const query = new URLSearchParams({
    select: table === "profiles" ? "id,role,suspended" : column,
    [column]: "eq." + owner,
    limit: "1",
  });
  return get(i, "/rest/v1/" + table + "?" + query);
});
console.log(
  "Both learners can see their own records and no peer rows across all six tested tables.",
);
