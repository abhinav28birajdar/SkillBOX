import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
test("learning streaks use unique local dates and allow today to be unfinished", () => {
  const { streakStats } = loadPure("streak");
  const now = new Date(2027, 0, 1, 10);
  const event = (day) => ({
    earned_at: new Date(2027, 0, day, 9).toISOString(),
  });
  const data = [0, 0, -1, -5, -6, -7, -8, 3].map(event);
  const s = streakStats(data, now);
  assert.deepEqual([s.current, s.best, s.total, s.done], [2, 4, 6, false]);
  const today = streakStats([...data, event(1)], now);
  assert.equal(today.current, 3);
  assert.equal(today.week.at(-1).today, true);
  assert.equal(today.week.at(-1).active, true);
  assert.equal(streakStats(data, new Date(2027, 0, 2)).current, 0);
  assert.equal(streakStats([], now).total, 0);
});
test("skill guide follows up on the right sport and separates coaching from practice", () => {
  const { filterTopics, topicGroups } = loadPure("skills");
  assert.deepEqual(
    Array.from(topicGroups, (g) => g.topics.length),
    [30, 25, 15, 20, 25, 30, 20, 25, 30, 20],
  );
  assert.equal(
    new Set(topicGroups.flatMap((g) => g.topics.map((t) => t[0]))).size,
    240,
  );
  assert.equal(filterTopics("CAJON")[0].topics[0][0], "Cajón");
  const { advise, matchSkill, skills } = loadPure("skills");
  assert.equal(skills.length, 240);
  assert.equal(matchSkill("try C++ today")[0], "C++");
  assert.equal(matchSkill("I play bass guitar")[0], "Bass guitar");
  assert.equal(matchSkill("learn React Native")[0], "React Native");
  for (const item of skills) assert.equal(matchSkill(item[0])?.[0], item[0]);
  const football = advise("Teach me soccer", "").topics[0];
  assert.equal(football[0], "Football");
  assert.match(advise("weekly plan", "", football).text, /Day 7/);
  assert.match(
    advise("How do I teach this skill?", "", football).text,
    /Coach studio/,
  );
  assert.equal(
    advise("What should I learn this year?", "Guitar").topics[0][0],
    "Guitar",
  );
  assert.equal(advise("basketball", "", football).topics[0][0], "Basketball");
  assert.ok(
    advise("musical instruments", "").topics.some(([s]) => s === "Piano"),
  );
});
test("coach distances sort all matching public venues without confusing longitude wrap", () => {
  const { orderedVenues, distanceKm } = loadPure("venue");
  const origin = { latitude: 0, longitude: 179.99 };
  const rows = [
    { name: "Club A", topics: ["Football"], lat_e4: 0, lon_e4: 1780000 },
    { name: "Club B", topics: ["Football"], lat_e4: 0, lon_e4: -1799900 },
    { name: "Club C", topics: ["Coding"], lat_e4: 0, lon_e4: 1799900 },
  ];
  const list = orderedVenues(rows, " FOOTBALL ", origin);
  assert.deepEqual(
    list.map((r) => r.name),
    ["Club B", "Club A"],
  );
  assert.equal(list[0].km.toFixed(1), "2.2");
  assert.equal(orderedVenues(rows, "coding")[0].km, undefined);
  assert.throws(() => distanceKm({ latitude: 91, longitude: 0 }, rows[0]));
});
test("availability compares numeric versions, prioritizes maintenance and tolerates malformed configuration", () => {
  const { availability } = loadPure("service");
  assert.equal(
    availability({ maintenance: true, minimum: "5.10.0" }, "5.9.3"),
    "maintenance",
  );
  assert.equal(availability({ minimum: "5.10.0" }, "5.9.3"), "update");
  assert.equal(availability({ minimum: "5.0.1" }, "5.0.0"), "update");
  for (const minimum of ["5.10.0", "5.9.9", "4.99.1", "5.x.9", "", null])
    assert.equal(availability({ minimum }, "5.10.0"), null);
});
test("venue coordinates are bounded, rounded and encoded as map coordinates only", () => {
  const { mapUrl, coordinates } = loadPure("venue");
  const point = coordinates("18.52041", "73.85672");
  assert.deepEqual(point, { lat_e4: 185204, lon_e4: 738567 });
  const uri = new URL(mapUrl(point).embed);
  assert.equal(
    new URL(mapUrl(point).directions).searchParams.get("destination"),
    "18.5204,73.8567",
  );
  assert.equal(uri.origin, "https://www.openstreetmap.org");
  assert.equal(uri.searchParams.get("marker"), "18.5204,73.8567");
  assert.equal(new URL(mapUrl().embed).searchParams.has("marker"), false);
  for (const [a, b] of [
    ["85.1", "0"],
    ["0", "181"],
    ["0", ""],
    ["-90", "0"],
    ["0", "1&layer=other"],
    ["NaN", "0"],
  ])
    assert.throws(() => coordinates(a, b), /decimal/);
});
test("no Expo Router screen shares a name with a nested navigator", () => {
  for (const entry of readdirSync("app", { recursive: true })) {
    if (!entry.endsWith(".tsx")) continue;
    const route = "app/" + entry.slice(0, -4);
    assert.ok(
      !existsSync(route + "/_layout.tsx"),
      "Move the duplicate route into " + route + "/index.tsx",
    );
  }
  assert.ok(existsSync("app/lessons/[id]/quiz/index.tsx"));
});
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
function vaultFixture() {
  const data = new Map();
  const { sessionStorage } = loadPure("../../lib/sessionStorage");
  const vault = {
    getItemAsync: async (key) => data.get(key) ?? null,
    setItemAsync: async (key, value) => {
      assert.ok(Buffer.byteLength(value) < 2048);
      assert.equal(Buffer.from(value).toString(), value);
      data.set(key, value);
    },
    deleteItemAsync: async (key) => {
      data.delete(key);
    },
  };
  return { vault, data, storage: sessionStorage(vault) };
}
test("Android push requests permission before opt-in and refuses another account's refresh", async () => {
  const src = readFileSync("components/platform/push.ts", "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const store = new Map(),
    actions = [];
  let granted = false,
    user = "one",
    failProvider = false;
  const ok = { setHeader: () => Promise.resolve({ data: true, error: null }) };
  const db = {
    auth: {
      getSession: async () => ({
        data: {
          session: { user: { id: user }, access_token: "local-fixture" },
        },
      }),
    },
    rpc: (_, args) => {
      actions.push(args.push_token ? "bind" : "unlink");
      return ok;
    },
    from: () => ({
      upsert: () => {
        actions.push("opt-in");
        return { select: () => ({ single: () => ok }) };
      },
    }),
  };
  const modules = {
    "react-native": { Platform: { OS: "android" } },
    "expo-constants": {
      default: { expoConfig: { extra: { androidPushConfigured: true } } },
    },
    "expo-crypto": { randomUUID: () => "local-installation" },
    "expo-secure-store": {
      getItemAsync: async (k) => store.get(k) ?? null,
      setItemAsync: async (k, v) => store.set(k, v),
      deleteItemAsync: async (k) => store.delete(k),
    },
    "@/lib/client": { db, read: async (r) => (await r).data },
    "expo-notifications": {
      AndroidImportance: { DEFAULT: 3 },
      setNotificationChannelAsync: async () => {},
      getPermissionsAsync: async () => ({ granted, canAskAgain: false }),
      getExpoPushTokenAsync: async () => {
        if (failProvider) throw Error("provider offline");
        return { data: "fixture" };
      },
    },
  };
  const api = {};
  new Function("exports", "require", "process", outputText)(
    api,
    (name) => modules[name],
    { env: { EXPO_PUBLIC_EAS_PROJECT_ID: "local" } },
  );
  await assert.rejects(api.register("one", true), /Allow SkillBOX/);
  granted = true;
  failProvider = true;
  await assert.rejects(api.register("one", true), /provider offline/);
  assert.deepEqual(actions, []);
  failProvider = false;
  await api.register("one", true);
  assert.deepEqual(actions, ["opt-in", "bind"]);
  assert.equal(await api.registered("one"), true);
  user = "two";
  await assert.rejects(api.register("one"), /Account changed/);
  await api.register("two");
  assert.deepEqual(actions, ["opt-in", "bind"]);
  user = "one";
  await Promise.all([api.register("one"), api.unlink("one")]);
  assert.equal(await api.registered("one"), false);
  assert.equal(actions.at(-1), "unlink");
});
test("native session migration, interrupted rotation, concurrency and recovery", async () => {
  const { storage, vault, data } = vaultFixture();
  data.set("session", "old");
  assert.equal(await storage.getItem("session"), "old");
  const value = "a".repeat(511) + "🌱".repeat(1850) + "学习".repeat(550);
  await storage.setItem("session", value);
  assert.equal(await storage.getItem("session"), value);
  const set = vault.setItemAsync;
  vault.setItemAsync = async (key, v) => {
    if (key.endsWith(".1.2")) throw Error("interrupted");
    await set(key, v);
  };
  await assert.rejects(storage.setItem("session", value + "2"), /interrupted/);
  assert.equal(await storage.getItem("session"), value);
  assert.ok(![...data.keys()].some((key) => key.startsWith("session.part.1.")));
  vault.setItemAsync = set;
  const writes = [
    storage.setItem("session", value + "3"),
    storage.getItem("session"),
    storage.removeItem("session"),
    storage.getItem("session"),
  ];
  assert.deepEqual(await Promise.all(writes), [
    undefined,
    value + "3",
    undefined,
    null,
  ]);
  assert.equal(data.size, 0);
  await storage.setItem("session", value);
  data.delete("session.part.0.1");
  await assert.rejects(storage.getItem("session"), /incomplete/);
  data.set("session", "skillbox.parts.v1:invalid");
  await assert.rejects(storage.getItem("session"), /saved sign-in/);
  await storage.removeItem("session");
  assert.equal(data.size, 0);
});
test("Supabase Auth restores a large account on cold launch and clears it on logout with a local transport", async () => {
  const { AuthClient, processLock } = await import("@supabase/supabase-js");
  const { storage, data } = vaultFixture();
  const actor = {
    id: "local-learner",
    user_metadata: { bio: "课程".repeat(1500) },
  };
  let calls = 0;
  function client() {
    return new AuthClient({
      url: "https://example.invalid/auth/v1",
      storage,
      storageKey: "local-session",
      autoRefreshToken: false,
      persistSession: true,
      detectSessionInUrl: false,
      lock: processLock,
      fetch: async (url) => {
        calls++;
        if (String(url).includes("/logout"))
          return new Response(null, { status: 204 });
        assert.match(String(url), /\/token\?grant_type=password/);
        return Response.json({
          user: actor,
          expires_in: 3600,
          access_token: "local-access",
          refresh_token: "local-refresh",
          token_type: "bearer",
        });
      },
    });
  }
  const first = client();
  const login = await first.signInWithPassword({
    email: "learner@example.invalid",
    password: "local-fixture",
  });
  assert.equal(login.error, null);
  assert.ok(data.size > 2);
  const reopened = client();
  const restored = await reopened.getSession();
  assert.deepEqual(restored.data.session.user, actor);
  assert.equal(calls, 1);
  assert.equal((await reopened.signOut({ scope: "local" })).error, null);
  assert.equal((await client().getSession()).data.session, null);
  assert.equal(data.size, 0);
});
test("course publishing and learner start or resume use the current curriculum", () => {
  const { checkBasics, checkLesson, nextLesson } = loadPure("curriculum");
  assert.throws(() => checkBasics(" a ", "Course"), /title/);
  assert.throws(() => checkBasics("Teaching", " "), /Describe/);
  assert.throws(() => checkLesson(" ", "A", "B", "article", ""), /module/);
  assert.throws(() => checkLesson("1", "A", "B", "video", ""), /MP4/);
  assert.throws(() => checkLesson("1", "A", "B", "document", ""), /PDF/);
  checkLesson("1", "A", "B", "video", "course/file");
  const lessons = [{ id: "1" }, { id: "2" }];
  const progress = [{ lesson: "3", completed: true }];
  assert.deepEqual(nextLesson(lessons, progress), {
    id: "1",
    label: "Start course",
  });
  progress.push({ lesson: "1", completed: true });
  assert.deepEqual(nextLesson(lessons, progress), {
    id: "2",
    label: "Resume course",
  });
  progress.push({ lesson: "2", completed: true });
  assert.equal(nextLesson(lessons, progress), null);
});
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
test("map projects equator, wraps across the dateline and skips offscreen tiles", () => {
  const { worldPoint, tileLayout } = loadPure("venue");
  const center = worldPoint({ lat_e4: 0, lon_e4: 0 }, 4);
  assert.equal(center.x, 2048);
  assert.equal(center.y, 2048);
  const list = tileLayout(-1, -1, 257, 257, 4);
  assert.equal(list.length, 2);
  assert.match(list[0].uri, /\/4\/15\/0.png$/);
  assert.match(list[1].uri, /\/4\/0\/0.png$/);
});
test("email codes preserve leading zeros and reject malformed tokens", () => {
  const { validCode, normalizeCode, validAddress } = loadPure("mail");
  for (const v of ["000123", "0000 1234", "012-345", "0123456789"])
    assert.equal(validCode(v), true);
  for (const v of ["1", "12345", "12345678901", "1234a567", "11.23.40"])
    assert.equal(validCode(v), false);
  assert.equal(normalizeCode(" 0012-3456 "), "00123456");
  assert.equal(validAddress("no@address"), false);
});
test("verification cooldown uses wall clock and separates recipients and purposes", () => {
  const { requestWindow } = loadPure("mail");
  const timer = requestWindow();
  timer.start("signup", " Learner@Example.invalid ", 1000);
  assert.equal(timer.remaining("signup", "learner@example.invalid", 1001), 60);
  assert.equal(timer.remaining("recovery", "learner@example.invalid", 1001), 0);
  assert.equal(timer.remaining("signup", "other@example.invalid", 1001), 0);
  assert.equal(timer.remaining("signup", "learner@example.invalid", 60999), 1);
  assert.equal(timer.remaining("signup", "learner@example.invalid", 61000), 0);
});
test("rejected mail attempts never act as a successful verification request", () => {
  const { requestWindow, deliveryError } = loadPure("mail");
  const timer = requestWindow();
  const address = "owner@example.invalid";
  timer.start("signup", address, 2000, false);
  assert.equal(timer.blocked("signup", address.toUpperCase(), 2001), true);
  assert.equal(timer.blocked("recovery", address, 2001), false);
  assert.equal(timer.blocked("signup", address, 62000), false);
  timer.start("signup", address, 62000);
  assert.equal(timer.blocked("signup", address, 62001), false);
  assert.equal(timer.remaining("signup", address, 62001), 60);
  assert.equal(
    deliveryError({ error_code: "over_email_send_rate_limit", code: 429 })
      .limited,
    true,
  );
  assert.match(
    deliveryError({ message: "Error sending confirmation email: confidential" })
      .message,
    /couldn’t send/,
  );
  assert.doesNotMatch(
    deliveryError({ message: "Error sending recovery email: confidential" })
      .message,
    /confidential/,
  );
});
test("existing Android build settings resolve to approved README policy sections", () => {
  const { policyUrl } = require("../lib/policy.js");
  const origin = "https://github.com/abhinav28birajdar/SkillBOX/blob/master/";
  const readme = readFileSync("README.md", "utf8");
  for (const [file, title] of [
    ["TERMS", "SkillBOX terms of use"],
    ["PRIVACY", "SkillBOX privacy policy"],
  ]) {
    const url =
      origin + "README.md#" + title.toLowerCase().replaceAll(" ", "-");
    assert.equal(policyUrl(origin + "docs/" + file + ".md"), url);
    assert.equal(policyUrl(url), url);
    assert.ok(readme.includes("## " + title));
  }
  assert.doesNotMatch(readme, /\]\([^)]*\.md(?:#|\))/i);
});
test("email errors never expose provider payloads", () => {
  const { deliveryError } = loadPure("mail");
  for (const item of [
    { code: "email_address_not_authorized" },
    { code: "otp_expired" },
    { status: 500 },
    { code: "weak_password" },
    { status: 429 },
  ]) {
    const result = deliveryError({ ...item, message: "sensitive detail" });
    assert.doesNotMatch(result.message, /sensitive/);
    assert.equal(result.limited, item.status === 429);
  }
  assert.equal(
    deliveryError({ code: "over_email_send_rate_limit" }).limited,
    true,
  );
});
test("activity widgets use one connection, scope updates and reject stale callbacks", () => {
  const { activityFeed } = loadPure("activity");
  let connections = 0,
    close = 0,
    events,
    all = 0,
    own = 0,
    shared = 0;
  const subscribe = activityFeed((send) => {
    connections++;
    events = send;
    return () => close++;
  });
  const stops = Array.from({ length: 100 }, () => subscribe(() => all++));
  stops.push(
    subscribe(() => own++, "owner=eq.alex"),
    subscribe(() => shared++, "catalog"),
  );
  const old = events;
  assert.equal(connections, 1);
  events("jules");
  events("alex");
  events(null);
  assert.equal(all, 300);
  assert.equal(own, 1);
  assert.equal(shared, 1);
  for (const stop of stops) {
    stop();
    stop();
  }
  assert.equal(close, 1);
  const stop = subscribe(() => all++);
  old("alex");
  assert.equal(all, 300);
  events();
  assert.equal(all, 301);
  stop();
  assert.equal(close, 2);
});
test("a burst during a slow read schedules one follow-up and no work after blur", async () => {
  const { latestRead } = loadPure("activity");
  let calls = 0,
    release;
  const block = new Promise((r) => {
    release = r;
  });
  const job = latestRead(async () => {
    calls++;
    await block;
  });
  const done = job.refresh();
  for (let i = 0; i < 10000; i++) void job.refresh();
  assert.equal(calls, 1);
  release();
  await done;
  assert.equal(calls, 2);
  job.stop();
  await job.refresh();
  assert.equal(calls, 2);
});
test("confirmation and recovery templates each render one in-app code without external trackers", () => {
  const config = readFileSync("supabase/config.toml", "utf8");
  for (const name of ["confirmation", "recovery"]) {
    const file = "supabase/templates/" + name + ".html";
    const source = readFileSync(file, "utf8");
    assert.ok(config.includes("[auth.email.template." + name + "]"));
    assert.ok(config.includes("./" + file));
    assert.equal(source.match(/\{\{\s*\.Token\s*\}\}/g)?.length, 1);
    assert.doesNotMatch(
      source,
      /https?:|TokenHash|ConfirmationURL|\.Email|\.Data/,
    );
    assert.match(
      source,
      name === "confirmation" ? /Verify your email/ : /Choose a password/,
    );
  }
});

test("all interface themes preserve AA text contrast and the four type sizes", () => {
  const { palette, layout, type } = loadPure("display");
  assert.deepEqual(Object.values(type), [12, 14, 20, 32]);
  const light = (hex) => {
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const ratio = (a, b) =>
    (Math.max(light(a), light(b)) + 0.05) /
    (Math.min(light(a), light(b)) + 0.05);
  for (const theme of ["light", "dark"])
    for (const contrast of [true, false]) {
      const c = palette({ theme, large: false, contrast }, null);
      for (const fg of [c.ink, c.muted, c.accent, c.warn]) {
        for (const bg of [c.paper, c.card, c.tint]) {
          assert.ok(ratio(fg, bg) >= 4.5, theme + " " + fg + " on " + bg);
        }
      }
      assert.ok(ratio(c.onFill, c.fill) >= 4.5);
      assert.ok(ratio(c.inputEdge, c.paper) >= 3);
    }
  for (const width of [320, 390, 768, 1024, 1440]) {
    const { gutter, inset, wide } = layout(width);
    assert.equal((gutter % 8) + (inset % 8), 0);
    assert.equal(wide, width >= 880);
  }
});
