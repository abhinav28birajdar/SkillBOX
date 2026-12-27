const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const app = require("../app.json").expo;
function setting(name) {
  const v = process.env[name]?.trim();
  assert.ok(v, "Missing " + name);
  return v;
}
function fingerprint(name) {
  const value = setting(name).replaceAll(":", "").toLowerCase();
  assert.match(value, /^[a-f0-9]{64}$/);
  return value;
}
function run(exe, ...args) {
  return execFileSync(exe, args, {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
  }).trim();
}
function inspectApk(report, badging, files, pin, versionCode) {
  const identities = [
    ...report.matchAll(
      /^Signer #\d+ certificate SHA-256 digest:\s*([a-f0-9]+)\s*$/gim,
    ),
  ];
  assert.deepEqual(
    identities.map((m) => m[1].toLowerCase()),
    [pin],
  );
  assert.doesNotMatch(report, /CN\s*=\s*Android Debug/i);
  const match = badging.match(
    /^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/m,
  );
  assert.deepEqual(match?.slice(1), [
    app.android.package,
    versionCode,
    app.version,
  ]);
  assert.doesNotMatch(badging, /^application-debuggable/m);
  assert.match(files, /^assets\/index\.android\.bundle\r?$/m);
}
async function digest(file) {
  const hash = createHash("sha256");
  for await (const bytes of fs.createReadStream(file)) hash.update(bytes);
  return hash.digest("hex");
}
async function main() {
  const dir = path.resolve(process.argv[2] || ".");
  const prefix = "SkillBOX-v" + app.version + "-android";
  const apk = path.join(dir, prefix + ".apk"),
    aab = path.join(dir, prefix + ".aab");
  const sdk = setting("ANDROID_BUILD_TOOLS");
  const bundletool = setting("BUNDLETOOL_JAR");
  const pin = fingerprint("APK_CERT_SHA256"),
    upload = fingerprint("AAB_CERT_SHA256");
  const code = setting("APK_VERSION_CODE"),
    bundleCode = setting("AAB_VERSION_CODE");
  for (const n of [code, bundleCode]) assert.match(n, /^[1-9]\d*$/);
  assert.equal(await digest(bundletool), fingerprint("BUNDLETOOL_SHA256"));
  const initial = await Promise.all([digest(apk), digest(aab)]);
  const aapt = path.join(
    sdk,
    process.platform === "win32" ? "aapt.exe" : "aapt",
  );
  const report = run(
    "java",
    "-jar",
    path.join(sdk, "lib", "apksigner.jar"),
    "verify",
    "--print-certs",
    apk,
  );
  inspectApk(
    report,
    run(aapt, "dump", "badging", apk),
    run(aapt, "list", apk),
    pin,
    code,
  );
  run("java", path.join(__dirname, "VerifyBundle.java"), aab, upload);
  const tool = (...args) =>
    run("java", "-jar", bundletool, ...args, "--bundle=" + aab);
  tool("validate");
  const manifest = tool("dump", "manifest", "--module=base");
  assert.doesNotMatch(
    manifest,
    /android:(?:debuggable|testOnly)\s*=\s*"(?!false")[^"]*"/,
  );
  for (const [attr, value] of [
    ["package", app.android.package],
    ["android:versionCode", bundleCode],
    ["android:versionName", app.version],
  ])
    assert.equal(
      tool("dump", "manifest", "--module=base", "--xpath=/manifest/@" + attr),
      value,
    );
  const sums = [];
  for (const [i, file] of [apk, aab].entries()) {
    assert.equal(await digest(file), initial[i]);
    sums.push(initial[i] + "  " + path.basename(file));
  }
  fs.writeFileSync(path.join(dir, "SHA256SUMS.txt"), sums.join("\n") + "\n", {
    flag: "wx",
  });
  console.log(
    "Android artifact identity checks passed. Device tests still required.",
  );
}
module.exports = { inspectApk };
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
