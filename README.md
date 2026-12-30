# SkillBOX

Learn a skill, join a class or publish a course. SkillBOX runs on Expo Router and Supabase. Choose **Customer** to learn or **Business** to apply to teach. The same account can take courses while an application is under review.

![SkillBOX Home, dark mode course discovery and a learner’s course progress](docs/screenshots/learning-preview.png)

These phone-sized screenshots show the running web app with a local test learner and class. The test data stays in an isolated database.

![SkillBOX welcome screen, dark mode Customer and Business options, and sign-in screen](docs/screenshots/skillbox-preview.png)

These are captures of the running web export at phone dimensions. The illustrations, Fraunces and DM Sans are bundled with the app. Recreate the preview with `node scripts/showcase.cjs` after the web setup below.

The [signed Android testing pre-release](https://github.com/abhinav28birajdar/SkillBOX/releases/tag/v5.0.0-rc.1) predates this interface. Current changes are under verification. See the [integration audit](docs/AUDIT.md), [route matrix](docs/routes.md) and [deployment guide](DEPLOYMENT.md) before deploying.

## Development

Use Node 22 or later. Run `npm ci`, copy `.env.example` to `.env.local` and populate the two public Supabase settings from the authorized project. Keep signing credentials and server keys outside Expo. Run `npm start` for device development or `npm run web` for web. Use a standalone development build for the skillbox scheme.

Run `npm test`, `npm run type-check`, `npm run lint`, `npx expo install --check`, `npx expo-doctor` and `npx expo export --platform all`. Run `npm run format` before a pull request. Regenerate the database contract with `npm run types:db`. The test database is temporary and isolated.

## Web smoke test

Use a configured export, Chrome and Node 22. Install the isolated test dependency with `npm install --prefix .cache/browser --ignore-scripts playwright-core@1.56.1`. Set NODE_PATH to the absolute path of .cache/browser/node_modules and run `node scripts/web-smoke.cjs`. The test serves dist on loopback, uses new browser contexts and submits no working credentials. CI runs it when the two public Supabase variables are configured at repository level. Set SCREENSHOT_DIR to capture the welcome screen.

[Compact light layout](docs/screenshots/light-welcome.png) · [Wide dark layout](docs/screenshots/dark-welcome.png)

Run `node tests/web-learning.cjs` with the same setup. The browser test uses isolated accounts, an intercepted Auth and REST transport, and a temporary database running the SQL migrations. It exercises approval, venue discovery, drafts, enrollment, timed quiz restoration, submissions, grading, class announcements, group discussions and logout. Set `SKILLBOX_LIVE_MAP=1` to check the OpenStreetMap marker and tiles over the network. To recreate both previews, set `SCREENSHOT_DIR` to `.cache/review` for both browser tests and then run `node scripts/showcase.cjs` with the same setting. Live Auth, device push, Storage and email delivery need separate checks.

## Pilot

From Welcome, open Explore free courses to browse published summaries. Selecting a course takes a guest through sign-in. After confirming your email, choose a unique username and complete your profile. In Profile, apply to teach. After approval, select Check application status. Open Instructor dashboard to start a course. Save the title and description, add lessons in order, confirm free access, review and publish. Use a different learner account to check discovery and enrollment. Private lessons require enrollment. Use only licensed content.

Learners can pause their account in Privacy. Sync offline notes first. On a fresh sign-in, choose Resume my account to regain access. Profile visibility, leaderboard sharing and push stay off until you turn them back on.

An approved instructor can share a public training venue from the instructor dashboard. Enter decimal coordinates, preview the location, then confirm publication. Open Training map from Home or Explore to find venues by city. The map uses [OpenStreetMap](https://www.openstreetmap.org/copyright) and requires an internet connection. No device location permission is requested.

## License

Copyright © 2026 SkillBox. All rights reserved.
