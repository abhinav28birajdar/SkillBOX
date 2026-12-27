# SkillBOX

A learning platform built with Expo Router and Supabase. This branch is under integration. See the [verification report](docs/AUDIT.md), [route matrix](docs/routes.md) and [deployment guide](DEPLOYMENT.md) before using it. No signed release is available from this work.

## Development

Use Node 22 or later. Run `npm ci`, copy `.env.example` to `.env.local` and populate the two public Supabase settings from the authorized project. Keep signing credentials and server keys outside Expo. Run `npm start` for device development or `npm run web` for web. Use a standalone development build for the skillbox scheme.

Run `npm test`, `npm run type-check`, `npm run lint`, `npx expo install --check`, `npx expo-doctor` and `npx expo export --platform all`. Run `npm run format` before a pull request. Regenerate the database contract with `npm run types:db`. The test database is temporary and isolated.

## Web smoke test

Use a configured export, Chrome and Node 22. Install the isolated test dependency with `npm install --prefix .cache/browser --ignore-scripts playwright-core@1.56.1`. Set NODE_PATH to the absolute path of .cache/browser/node_modules and run `node scripts/web-smoke.cjs`. The test serves dist on loopback, uses new browser contexts and submits no working credentials. CI runs it when the two public Supabase variables are configured at repository level. Set SCREENSHOT_DIR to capture the welcome screen.

[Compact light layout](docs/screenshots/light-welcome.png) · [Wide dark layout](docs/screenshots/dark-welcome.png)

## Pilot

After confirming your email, choose a unique username and complete your profile. In Profile, apply to teach. An administrator can review a pending application at /admin/dashboard. Sign in again after approval. Use Instructor dashboard to start a course. Save the title and description, add lessons in order, confirm free access, review and publish. Use a different learner account to check discovery and enrollment. Private lessons require enrollment. Use only licensed content.

## License

Copyright © 2026 SkillBox. All rights reserved.
