const fs = require("node:fs"),
  assert = require("node:assert/strict");
const config = JSON.parse(fs.readFileSync(0, "utf8"));
const { ios, android } = config._internal.modResults;
const plist = ios.infoPlist;
assert.ok(
  plist.NSCameraUsageDescription && plist.NSPhotoLibraryUsageDescription,
);
for (const key of [
  "NSFaceIDUsageDescription",
  "NSMicrophoneUsageDescription",
  "NSMotionUsageDescription",
  "NSContactsUsageDescription",
  "NSLocationAlwaysUsageDescription",
  "NSLocationAlwaysAndWhenInUseUsageDescription",
])
  assert.ok(!plist[key], key);
const permissions = android.manifest.manifest["uses-permission"].map(
  (p) => p.$,
);
const removed = permissions
  .filter((p) => p["tools:node"] === "remove")
  .map((p) => p["android:name"]);
for (const key of [
  "RECORD_AUDIO",
  "SYSTEM_ALERT_WINDOW",
  "READ_EXTERNAL_STORAGE",
  "WRITE_EXTERNAL_STORAGE",
  "ACCESS_BACKGROUND_LOCATION",
  "FOREGROUND_SERVICE_LOCATION",
  "READ_CONTACTS",
  "USE_FINGERPRINT",
  "USE_BIOMETRIC",
])
  assert.ok(removed.includes("android.permission." + key), key);
assert.ok(
  permissions.some(
    (p) =>
      p["android:name"] === "android.permission.CAMERA" &&
      p["tools:node"] !== "remove",
  ),
);
assert.ok(plist.NSLocationWhenInUseUsageDescription);
assert.ok(!plist.UIBackgroundModes?.includes("location"));
for (const name of ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"])
  assert.ok(
    permissions.some(
      (p) =>
        p["android:name"] === "android.permission." + name &&
        p["tools:node"] !== "remove",
    ),
  );
console.log("Native permission configuration passed");
