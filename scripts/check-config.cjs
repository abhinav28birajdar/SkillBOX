const env = process.env;
const { expo } = require("../app.json");
if (
  env.EXPO_OWNER !== expo.owner ||
  env.EXPO_PUBLIC_EAS_PROJECT_ID !== expo.extra.eas.projectId ||
  env.EXPO_PUBLIC_SUPABASE_URL !== "https://stvxrheakkrnytwpdpht.supabase.co" ||
  !/^sb_publishable_[\w-]{20,}$/.test(
    env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
  ) ||
  !/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(
    env.EXPO_PUBLIC_EAS_PROJECT_ID || "",
  )
)
  throw Error("Missing verified SkillBOX deployment settings");
const { policyUrl } = require("../lib/policy.js");
const terms = policyUrl(env.EXPO_PUBLIC_TERMS_URL),
  privacy = policyUrl(env.EXPO_PUBLIC_PRIVACY_URL);
if (!terms || !privacy || terms === privacy)
  throw Error("Configure separate approved HTTPS terms and privacy links.");
