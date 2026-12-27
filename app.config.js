const fs = require("node:fs");
const path = require("node:path");
module.exports = ({ config }) => {
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  // EAS injects the Android client file at build time. Keep the server
  // credential exclusively on EAS, never in client config or the archive.
  const local = path.join(__dirname, ".cache/firebase/google-services.json");
  const google =
    process.env.GOOGLE_SERVICES_JSON ||
    (fs.existsSync(local) ? local : undefined);
  if (google) {
    const client = JSON.parse(fs.readFileSync(google, "utf8"));
    if (
      client.private_key ||
      client.project_info?.project_id !== "skillbox-deffb" ||
      !client.client?.some(
        (c) =>
          c.client_info?.android_client_info?.package_name ===
          config.android.package,
      )
    )
      throw Error(
        "Expected the SkillBOX Firebase Android client configuration.",
      );
  } else if (
    process.env.EAS_BUILD_PLATFORM === "android" &&
    process.env.EAS_BUILD === "true" &&
    ["release-apk", "production"].includes(process.env.EAS_BUILD_PROFILE)
  ) {
    throw Error(
      "Missing GOOGLE_SERVICES_JSON in the EAS production environment.",
    );
  }
  if (
    ["release-apk", "production", "ios-distribution"].includes(
      process.env.EAS_BUILD_PROFILE,
    )
  )
    require("./scripts/check-config.cjs");
  return {
    ...config,
    ...(process.env.EXPO_OWNER ? { owner: process.env.EXPO_OWNER } : {}),
    android: {
      ...config.android,
      ...(google ? { googleServicesFile: google } : {}),
    },
    extra: {
      ...config.extra,
      androidPushConfigured: !!google,
      ...(projectId ? { eas: { projectId } } : {}),
    },
  };
};
