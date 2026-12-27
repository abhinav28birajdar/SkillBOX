import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
const require = createRequire(import.meta.url);
const src = readFileSync("components/ThemedText.tsx", "utf8");
const { outputText } = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
});
const exports = {};
const colors = [];
function load(id) {
  if (id === "react-native")
    return {
      StyleSheet: { create: (s) => s },
      Text: ({ style, children }) => {
        colors.push(style[0].color);
        return createElement("span", null, children);
      },
    };
  if (id === "@/hooks/useThemeColor")
    return { useThemeColor: ({ light, dark }) => light || dark || "default" };
  return require(id);
}
new Function("exports", "require", outputText)(exports, load);
for (const [prop, color] of [
  ["lightColor", "white"],
  ["darkColor", "black"],
  ["type", "default"],
]) {
  test("ThemedText renders children with " + prop, () => {
    assert.equal(
      renderToStaticMarkup(
        createElement(exports.ThemedText, { [prop]: color }, "SkillBOX"),
      ),
      "<span>SkillBOX</span>",
    );
    assert.equal(colors.pop(), color);
  });
}
function loadPure(name) {
  const src = readFileSync("components/platform/" + name + ".ts", "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const api = {};
  new Function("exports", outputText)(api);
  return api;
}
test("restore only local signed-in destinations with valid identifiers", () => {
  const { destination } = loadPure("destination");
  const id = "01234567-1234-1234-1234-123456789abc";
  assert.deepEqual(
    destination("/groups", {
      circle: id,
      redirect: "https://example.com",
      course: ["bad"],
    }),
    { pathname: "/groups", params: { circle: id } },
  );
  assert.equal(destination("/courses/" + id, {}).params.id, id);
  for (const path of [
    "//example.com",
    "/auth/callback",
    "/courses/bad",
    "/admin",
    "/lessons/" + id + "/video/extra",
    "/payment",
  ])
    assert.equal(destination(path, {}), null);
});
test("printable certificate treats every supplied field as text", () => {
  const { certificateHTML } = loadPure("credential");
  const html = certificateHTML("<img src=x>", "A & B", '"date"', "<script>");
  assert.doesNotMatch(html, /<img|<script>/);
  assert.match(html, /A &amp; B/);
  assert.match(html, /&lt;img src=x&gt;/);
});
test("catalog escapes pattern operators and limits personal history", () => {
  const { escapeLike, interests, recentSearch } = loadPure("discovery");
  assert.equal(escapeLike("50%_"), "50\\%\\_");
  assert.deepEqual(interests("React, react;Math"), ["react", "math"]);
  assert.deepEqual(recentSearch(" React ", ["react", "iOS"]), ["React", "iOS"]);
  assert.equal(
    recentSearch(
      "new",
      Array.from({ length: 10 }, (_, i) => String(i)),
    ).length,
    8,
  );
});
test("playback retries preserve other devices and reject invalid or expired metadata", () => {
  const { reconcile, validPosition, availableOffline } = loadPure("resume");
  const p = { revision: 2, pending: true, seconds: 40 };
  assert.equal(reconcile(p, { revision: 2, seconds: 30 }), "save");
  assert.equal(reconcile(p, { revision: 3, seconds: 40 }), "acknowledged");
  assert.equal(reconcile(p, { revision: 3, seconds: 72 }), "conflict");
  assert.equal(reconcile(p, { revision: 4, seconds: 40 }), "conflict");
  assert.equal(
    reconcile({ ...p, pending: false }, { revision: 4, seconds: 20 }),
    "server",
  );
  assert.equal(validPosition(p), true);
  for (const value of [
    null,
    { ...p, seconds: -1 },
    { ...p, revision: 1.5 },
    { ...p, seconds: Infinity },
  ])
    assert.equal(validPosition(value), false);
  assert.equal(availableOffline(0, 86399999), true);
  assert.equal(availableOffline(0, 86400000), false);
  assert.equal(availableOffline(500, 100), false);
});
test("provider controls require explicit enablement and a single valid callback code", () => {
  const { enabledProviders, oauthCode } = loadPure("provider");
  assert.deepEqual(
    enabledProviders({ external: { google: "true", apple: false } }),
    [],
  );
  assert.deepEqual(
    enabledProviders({ external: { google: true, apple: true, phone: true } }),
    ["google", "apple"],
  );
  assert.equal(oauthCode("skillbox://auth/callback?code=valid"), "valid");
  for (const url of [
    "https://auth/callback?code=bad",
    "skillbox://other/callback?code=bad",
    "skillbox://auth/callback?code=x&code=y",
    "skillbox://auth/callback?error=denied",
    "skillbox://auth/callback?code=x#token",
  ])
    assert.throws(() => oauthCode(url));
});
test("device appearance falls back safely and honors explicit accessibility settings", () => {
  const { palette, parseDisplay } = loadPure("display");
  for (const input of [
    "{",
    "null",
    null,
    '{"theme":"blue","large":"false","contrast":1}',
  ])
    assert.deepEqual(parseDisplay(input), {
      theme: "system",
      large: false,
      contrast: false,
    });
  assert.equal(palette(parseDisplay(null), "dark").dark, true);
  const c = palette(
    parseDisplay('{"theme":"light","large":true,"contrast":true}'),
    "dark",
  );
  assert.equal(c.scale, 1.25);
  assert.equal(c.ink, "#000000");
  assert.equal(c.dark, false);
});
test("release evidence rejects a debug flag, wrong signer, version, or missing offline bundle", () => {
  const { inspectApk } = require("../scripts/verify-android.cjs");
  const { version, android } = require("../app.json").expo;
  const pin = "a".repeat(64);
  const args = [
    "Signer #1 certificate SHA-256 digest: " + pin,
    "package: name='" +
      android.package +
      "' versionCode='7' versionName='" +
      version +
      "'",
    "assets/index.android.bundle",
    pin,
    "7",
  ];
  inspectApk(...args);
  for (const [index, replacement] of [
    [0, args[0] + "\nSigner #2 certificate SHA-256 digest: " + pin],
    [0, "CN=Android Debug\n" + args[0]],
    [1, args[1] + "\napplication-debuggable"],
    [2, ""],
    [3, "b".repeat(64)],
    [4, "8"],
  ]) {
    const altered = [...args];
    altered[index] = replacement;
    assert.throws(() => inspectApk(...altered));
  }
});
test("history preserves microsecond ordering and reminder taps require the active account", () => {
  const { olderThan, reminderId } = loadPure("history");
  const id = "01234567-1234-1234-1234-123456789abc",
    created_at = "2026-12-26T02:03:04.123456+00:00";
  assert.equal(
    olderThan({ id, created_at }),
    "created_at.lt." +
      created_at +
      ",and(created_at.eq." +
      created_at +
      ",id.lt." +
      id +
      ")",
  );
  assert.throws(() =>
    olderThan({ id, created_at: created_at + ",seen.eq.true" }),
  );
  assert.equal(reminderId("a", "study-a-" + id, id), id);
  assert.equal(reminderId("b", "study-a-" + id, id), null);
  assert.equal(reminderId("a", "study-a-../", "../"), null);
});
test("policy links reject credentials, non-HTTPS schemes and placeholder hosts", () => {
  const { policyUrl } = require("../lib/policy.js");
  for (const raw of [
    undefined,
    "javascript:alert(1)",
    "https://example.com/privacy",
    "http://site.com/terms",
    "https://user@site.com/terms",
    "https://site.com/?token=value",
    "https://localhost/",
    "https://127.0.0.1/",
  ])
    assert.equal(policyUrl(raw), null);
  assert.equal(
    policyUrl("https://legal.site.com/terms"),
    "https://legal.site.com/terms",
  );
});
test("learner verification requires positive owner evidence and rejects peer reads", async () => {
  const { checkLearners } = await import("../scripts/learner-boundary.mjs");
  const users = ["a", "b"];
  const select = (i, t, column, id) =>
    users[i] === id
      ? [{ [column]: id, role: "student", suspended: false }]
      : [];
  await checkLearners(users, select);
  await assert.rejects(
    checkLearners(users, (i, t, ...args) =>
      t === "notes" ? [] : select(i, t, ...args),
    ),
    /Inconclusive/,
  );
  await assert.rejects(
    checkLearners(users, (i, t, ...args) =>
      t === "submissions" && i === 1
        ? [{ student: "a" }]
        : select(i, t, ...args),
    ),
    /cross-account/,
  );
  await assert.rejects(checkLearners(["a", "a"], select), /distinct/);
});
test("queued notes retain failed writes and retry the original operation", async () => {
  const { parseNote, replayNotes } = loadPure("noteQueue");
  const a = {
    nonce: "01234567-1234-1234-1234-123456789abc",
    elapsed: 0,
    content: "x",
  };
  const b = {
    ...a,
    nonce: "11234567-1234-1234-1234-123456789abc",
    elapsed: 37,
  };
  assert.deepEqual(parseNote(JSON.stringify(b)), b);
  for (const bad of [
    { elapsed: -1 },
    { content: " " },
    { nonce: "../" },
    { elapsed: 2.2 },
  ])
    assert.throws(() => parseNote(JSON.stringify({ ...a, ...bad })));
  const removed = [];
  await assert.rejects(
    replayNotes(
      [a, b],
      async (n) => (n === a ? "id" : ""),
      async (n) => removed.push(n.nonce),
    ),
  );
  assert.deepEqual(removed, [a.nonce]);
  await replayNotes(
    [b],
    async (n) => n.nonce,
    async (n) => removed.push(n.nonce),
  );
  assert.deepEqual(removed, [a.nonce, b.nonce]);
});
test("account erasure binds both sessions to one user and limits file cleanup", async () => {
  const { authorize, filesFor } =
    await import("../supabase/functions/delete-account/guard.mjs");
  const a = { sub: "learner", session_id: "original", role: "authenticated" },
    b = {
      ...a,
      session_id: "fresh",
      amr: [{ method: "password", timestamp: 950 }],
    };
  assert.equal(authorize(a, b, 1000), "learner");
  for (const patch of [
    { role: "anon" },
    { sub: "other" },
    { session_id: "original" },
    { amr: [] },
    { amr: [{ method: "otp", timestamp: 950 }] },
    { amr: [{ method: "password", timestamp: 1020 }] },
  ])
    assert.equal(authorize(a, { ...b, ...patch }, 1000), null);
  assert.equal(authorize(a, b, 1251), null);
  const f = { bucket: "avatars", path: "learner/picture.jpg" };
  assert.deepEqual(filesFor("learner", [f], "avatars"), [f.path]);
  for (const patch of [
    { bucket: "lessons" },
    { path: "other/picture.jpg" },
    { path: "learner/../other/picture.jpg" },
    { path: "learner/%2e%2e/a" },
  ])
    assert.throws(() => filesFor("learner", [{ ...f, ...patch }], "avatars"));
});
test("push payload protects text and distinguishes retry, receipt and ambiguous dispatch", async () => {
  const { payload, classify } =
    await import("../supabase/functions/deliver-notifications/provider.mjs");
  const job = { event: "event", token: "local", body: "private" };
  assert.deepEqual(payload(job).data, { event: "event" });
  assert.equal(JSON.stringify(payload(job)).includes("private"), false);
  assert.deepEqual(payload({ ...job, ticket: "t" }), { ids: ["t"] });
  assert.deepEqual(classify(null, 200, { data: { status: "ok", id: "t" } }), [
    "ticket",
    "t",
  ]);
  assert.deepEqual(classify("t", 200, { data: { t: { status: "ok" } } }), [
    "delivered",
    "",
  ]);
  assert.equal(
    classify(null, 200, {
      data: { status: "error", details: { error: "DeviceNotRegistered" } },
    })[0],
    "invalid",
  );
  assert.equal(classify(null, 429, null)[0], "retry");
  assert.equal(classify(null, 0, null)[0], "unknown");
  assert.equal(classify("t", 0, null)[0], "retry");
});
