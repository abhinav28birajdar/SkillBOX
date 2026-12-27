const assert = require("node:assert/strict");
const app = require("../app.json").expo,
  pkg = require("../package.json"),
  profiles = require("../eas.json").build;
assert.equal(app.version, pkg.version);
assert.equal(app.owner, "abhinav28birajdar");
assert.equal(app.slug, "skillbox-app");
assert.equal(app.extra.eas.projectId, "54cfec84-afb1-4821-81f9-7e06d0c4b3ee");
assert.equal(app.android.package, "com.skillbox.app");
assert.equal(app.ios.bundleIdentifier, app.android.package);
assert.equal(app.scheme, "skillbox");
assert.equal(profiles["release-apk"].android.buildType, "apk");
assert.equal(profiles.production.android.buildType, "app-bundle");
assert.equal(profiles["ios-distribution"].ios.simulator, false);
assert.equal(profiles["ios-distribution"].distribution, "store");
for (const profile of ["production", "release-apk", "ios-distribution"])
  assert.ok(!profiles[profile].developmentClient);
assert.ok(
  app.android.blockedPermissions.includes("android.permission.RECORD_AUDIO"),
);
if (process.argv.includes("--release")) {
  require("./check-config.cjs");
  assert.equal(process.env.RELEASE_VERSION, app.version);
  assert.equal(process.env.APPROVED_SHA, process.env.GITHUB_SHA);
  assert.match(process.env.GITHUB_SHA || "", /^[0-9a-f]{40}$/);
  assert.ok(process.env.EXPO_OWNER);
}
