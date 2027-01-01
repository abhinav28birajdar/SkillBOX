import assert from "node:assert/strict";
const base = process.env.EXPO_PUBLIC_SUPABASE_URL;
const apikey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
assert.ok(
  base === "https://stvxrheakkrnytwpdpht.supabase.co" &&
    apikey?.startsWith("sb_publishable_"),
);
const verification = await fetch(base + "/rest/v1/rpc/verify_certificate", {
  method: "POST",
  headers: { apikey, "Content-Type": "application/json" },
  body: JSON.stringify({ credential: crypto.randomUUID() }),
});
assert.equal(verification.status, 200);
assert.equal(await verification.json(), null);
for (const schema of ["skillbox_private", "skillbox_rpc"]) {
  const response = await fetch(base + "/rest/v1/rpc/verify_certificate", {
    method: "POST",
    body: JSON.stringify({ credential: crypto.randomUUID() }),
    headers: {
      apikey,
      "Content-Type": "application/json",
      "Content-Profile": schema,
    },
  });
  console.log(schema, response.status);
  assert.equal(response.status, 406);
}
for (const [name, body] of [
  ["service_status", {}],
  ["browse_courses", { term: "", page_number: 0 }],
]) {
  const response = await fetch(base + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { apikey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 200);
  const value = JSON.parse(await response.json());
  if (name === "service_status")
    assert.deepEqual(Object.keys(value).sort(), ["maintenance", "minimum"]);
  else {
    assert.ok(Array.isArray(value) && value.length <= 13);
    for (const course of value)
      assert.deepEqual(Object.keys(course).sort(), [
        "category",
        "difficulty",
        "id",
        "language",
        "summary",
        "title",
      ]);
  }
  console.log(name, response.status);
}
const endpoints = [
  "courses",
  "rpc/can_resume",
  "rpc/pause_account",
  "rpc/resume_account",
  "venues",
  "activity_updates",
  "recent_courses",
  "connections",
  "rpc/my_sessions",
  "announcements",
  "rpc/next_delivery",
  "content_reports",
  "quiz_drafts",
  "rpc/thread_summary",
  "preferences",
  "reminders",
  "thread_settings",
  "invitations",
  "referrals",
  "awards",
  "study_groups",
  "group_members",
  "group_posts",
  "platform_settings",
  "profiles",
  "enrollments",
  "lessons",
  "notifications",
  "messages",
  "rpc/collect_reminders",
  "rpc/standings",
];
for (const endpoint of endpoints) {
  const req = endpoint.startsWith("rpc/")
    ? { method: "POST", body: "{}" }
    : { method: "HEAD" };
  const response = await fetch(base + "/rest/v1/" + endpoint, {
    ...req,
    headers: { apikey, "Content-Type": "application/json" },
  });
  console.log(endpoint, response.status);
  assert.ok([401, 403].includes(response.status));
}
const args = {
  syllabus: ["cid"],
  group_directory: ["gid"],
  register_device: ["device", "push_token"],
  delivery_result: ["job", "claim", "outcome", "receipt"],
  append_note: ["lid", "nonce", "elapsed", "content"],
  report_content: ["area", "item", "reason"],
  review_content: ["report", "explanation"],
  create_assessment: [
    "cid",
    "section",
    "heading",
    "instructions",
    "minutes",
    "items",
    "nonce",
  ],
  assessment: [
    "lid",
    "operation",
    "run_id",
    "expected",
    "question",
    "selection",
    "flagged",
  ],
  prepare_erasure: ["subject_id"],
};
for (const [fn, fields] of Object.entries(args)) {
  const response = await fetch(base + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { apikey, "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(fields.map((key) => [key, null]))),
  });
  console.log(fn, response.status);
  assert.ok([401, 403].includes(response.status));
}
