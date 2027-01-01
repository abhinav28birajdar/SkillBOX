// Run only against a dedicated Android emulator with the signed app installed.
// No credential entry, clearing user storage or private screen captures.
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
const path = require("node:path");
const fs = require("node:fs");
const app = require("../app.json").expo;
const serial = process.env.ANDROID_SERIAL;
const name = process.env.SKILLBOX_QA_AVD;
assert.match(serial || "", /^emulator-[0-9]+$/);
assert.match(name || "", /^SkillBOX_[a-f0-9]{7,12}$/);
const sdk = process.env.ANDROID_HOME;
const binary = path.join(
  sdk,
  "platform-tools",
  process.platform === "win32" ? "adb.exe" : "adb",
);
function adb(...args) {
  return execFileSync(binary, ["-s", serial, ...args], {
    timeout: 30000,
    maxBuffer: 8 * 1024 * 1024,
  });
}
function text(...args) {
  return adb(...args)
    .toString()
    .trim();
}
const pkg = app.android.package;
function launch() {
  text("shell", "am", "force-stop", pkg);
  text("shell", "am", "start", "-W", "-n", pkg + "/.MainActivity");
}
function read() {
  const source = text("exec-out", "uiautomator", "dump", "/dev/tty");
  const result = [];
  for (const [m] of source.matchAll(/<node [^>]*>/g)) {
    if (!m.includes('package="' + pkg + '"')) continue;
    const get = (k) => m.match(new RegExp(" " + k + '="([^"]*)"'))?.[1] || "";
    const bounds = get("bounds").match(/\d+/g)?.map(Number);
    if (!bounds || bounds.length !== 4) continue;
    for (const key of ["text", "content-desc"]) {
      const s = get(key);
      if (s) result.push({ label: s, bounds });
    }
  }
  return result;
}
async function find(labels, scroll = false) {
  const start = Date.now();
  let swiped = 0;
  const dims = text("shell", "wm", "size").match(/(\d+)x(\d+)/);
  const w = Number(dims[1]),
    h = Number(dims[2]);
  while (Date.now() - start < 38000) {
    let items = [];
    try {
      items = read();
    } catch {
      await wait(650);
      continue;
    }
    const hit = items.find(
      (x) => labels.includes(x.label) && x.bounds[3] - x.bounds[1] >= 16,
    );
    if (hit) {
      console.log("Found", hit.label);
      return hit;
    }
    if (scroll && items.length && swiped < 3 && Date.now() - start > 1800) {
      const mid = String(Math.floor(w / 2));
      text(
        "shell",
        "input",
        "swipe",
        mid,
        String(Math.floor(h * 0.7)),
        mid,
        String(Math.floor(h * 0.37)),
        "440",
      );
      swiped++;
    }
    await wait(500);
  }
  throw new Error("Timed out waiting for " + labels.join(" or "));
}
const see = (label) => find([label]);
async function tap(label, scroll = false) {
  const {
    bounds: [l, t, r, b],
  } = await find([label], scroll);
  text(
    "shell",
    "input",
    "tap",
    String(Math.floor((l + r) / 2)),
    String(Math.floor((t + b) / 2)),
  );
  await wait(500);
}
async function capture(key) {
  if (!process.env.SCREENSHOT_DIR) return;
  fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
  const png = adb("exec-out", "screencap", "-p");
  assert.ok(png.subarray(1, 4).toString() === "PNG");
  fs.writeFileSync(
    path.join(process.env.SCREENSHOT_DIR, "android-" + key + ".png"),
    png,
  );
}
async function main() {
  assert.equal(text("emu", "avd", "name").split(/\r?\n/)[0].trim(), name);
  assert.equal(text("shell", "getprop", "sys.boot_completed"), "1");
  const info = text("shell", "dumpsys", "package", pkg);
  assert.ok(info.includes("versionName=" + app.version));
  assert.doesNotMatch(info, /\bDEBUGGABLE\b/);
  launch();
  await see("Learn at your pace");
  await capture("welcome");
  const mode = (await find(["Switch to light mode", "Switch to dark mode"]))
    .label;
  const other = mode.includes("dark")
    ? "Switch to light mode"
    : "Switch to dark mode";
  await tap(mode);
  await see(other);
  await wait(800);
  launch();
  await see("Learn at your pace");
  await see(other);
  await tap("Get started", true);
  await see("How do you want to start?");
  await capture("roles");
  await tap("Start instructor application", true);
  await see("Create your account");
  await see("Coach");
  launch();
  await see("Learn at your pace");
  await tap(other);
  await tap("Get started", true);
  await tap("Create learner account", true);
  await see("Create your account");
  await see("Learner");
  launch();
  await see("Learn at your pace");
  await tap("Explore free courses", true);
  await see("Explore skills");
  await find(["No courses here yet", "Sign in to view course"], true);
  launch();
  await tap("Sign in", true);
  await see("Welcome back");
  await capture("login");
  await tap("Forgot password?", true);
  await see("Recover your account");
  launch();
  await see("Learn at your pace");
  console.log(
    "PASS Android guest launch, theme persistence, roles, hosted catalogue and recovery navigation",
  );
}
main().catch((e) => {
  console.error(e.message.slice(0, 200));
  process.exitCode = 1;
});
