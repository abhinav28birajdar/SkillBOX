# SkillBOX

Learn a skill, find a local coach or teach a class. **Learner** brings together lessons, streaks and practice ideas. **Coach studio** tracks published courses, unique learners and work waiting for a grade. Approved coaches can switch between both dashboards without signing out.

[Install Android RC 3 (APK)](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SkillBOX-v5.0.0-android.apk) · [Open the Expo web preview](https://skillbox-abhinav28birajdar--otp.expo.app) · [Watch the walkthrough (MP4)](https://github.com/abhinav28birajdar/SkillBOX/raw/refs/heads/master/docs/screenshots/skillbox-walkthrough.mp4) · [Browse 240 skills](docs/skills.md)

![Learner Home in light mode, Explore in dark mode and Coach studio](docs/screenshots/learning-preview.png)

## See a class from both sides

[![Play the SkillBOX walkthrough](docs/screenshots/walkthrough-cover.png)](https://github.com/abhinav28birajdar/SkillBOX/raw/refs/heads/master/docs/screenshots/skillbox-walkthrough.mp4)

The [silent walkthrough](https://github.com/abhinav28birajdar/SkillBOX/raw/refs/heads/master/docs/screenshots/skillbox-walkthrough.mp4) follows a coach starting a course and a learner exploring skills, finding a venue, enrolling, taking a quiz and receiving assignment feedback. It combines screen recordings and stills from the phone-sized web app. The accounts, location and example class are isolated test fixtures. The production catalogue contains only courses coaches publish.

## Find a skill

The same searchable picker is available in discovery, course creation, learning preferences, the guide and the training map. Tap **All skills** to browse a category. Coaches can choose **Other** to name a subject outside the list.

| Category | Skills | Examples |
| --- | ---: | --- |
| Sports | 30 | Cricket, Tennis, Rugby |
| Musical Instruments | 25 | Piano, Violin, Harmonium |
| Singing & Music | 15 | Ear training, Songwriting, Mastering audio |
| Dance | 20 | Ballet, Contemporary dance, Kuchipudi |
| Art & Creativity | 25 | Photography, Drawing, Digital painting |
| Technology | 30 | Python, TypeScript, HTML |
| Fitness & Adventure | 20 | Hiking, Pilates, Mobility training |
| Hobbies & Lifestyle | 25 | Chess, Gardening, Flower arranging |
| Professional Skills | 30 | Public speaking, Project management, Time management |
| Languages | 20 | Hindi, Tamil, Gujarati |
| **Total** | **240** | [Full directory](docs/skills.md) |

The skill guide runs locally. It matches topics to practice suggestions and helps plan a week of study. Search results and venue listings come from Supabase.

## On Android

![Sign-in, dark mode account selection and the skill directory on the signed Android app](docs/screenshots/android-preview.png)

Screens captured on a clean Android emulator with the signed RC 2 APK. [Compare the web onboarding screens](docs/screenshots/skillbox-preview.png).

## Release status

[Android RC 3](https://github.com/abhinav28birajdar/SkillBOX/releases/tag/v5.0.0-rc.3) is a testing pre-release. Install the [signed APK](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SkillBOX-v5.0.0-android.apk) on a test device. The [signed AAB](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SkillBOX-v5.0.0-android.aab) is for Play distribution. Verify downloads using [SHA-256 checksums](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SHA256SUMS.txt).

[What passed and what remains](docs/android-rc3.md) · [Build checks](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53244456276)

**Signup codes** require a verified email sender and the hosted confirmation template. The built-in sender was still restricted to team addresses during review. Follow the [email setup and inbox test](docs/email-verification.md) before public signup. External delivery, remote push and two-device signed-in testing remain open. The [screen index](docs/coverage.md) identifies shared screens and feature limits.

## Guides

| Topic | Documentation |
|---|---|
| App and data | [Architecture](ARCHITECTURE.md) · [Schema](DATABASE_SCHEMA.md) · [API](API_DOCUMENTATION.md) |
| Learning | [Accounts](AUTHENTICATION.md) · [Courses](COURSE_MANAGEMENT.md) · [Video](VIDEO_INFRASTRUCTURE.md) · [Notifications](NOTIFICATION_SYSTEM.md) · [Free enrollment](PAYMENT_INTEGRATION.md) |
| Operations | [Security](SECURITY.md) · [CI and distribution](CI_CD.md) · [Deployment](DEPLOYMENT.md) · [Backup and recovery](BACKUP_AND_RECOVERY.md) |
| History | [Baseline audit](docs/AUDIT.md) · [Original routes](docs/routes.md) · [Changelog](CHANGELOG.md) |

## Development

Use Node 22 or later. Run `npm ci`, copy `.env.example` to `.env.local` and populate the two public Supabase settings from the authorized project. Keep signing credentials and server keys outside Expo. Run `npm start` for device development or `npm run web` for web. Use a standalone development build for the skillbox scheme.

Run `npm test`, `npm run type-check`, `npm run lint`, `npx expo install --check`, `npx expo-doctor` and `npx expo export --platform all`. Run `npm run format` before a pull request. Regenerate the database contract with `npm run types:db`. The test database is temporary and isolated.

## Web smoke test

Use a configured export, Chrome and Node 22. Install the isolated test dependency with `npm install --prefix .cache/browser --ignore-scripts playwright-core@1.56.1`. Set NODE_PATH to the absolute path of .cache/browser/node_modules and run `node scripts/web-smoke.cjs`. The test serves dist on loopback, uses new browser contexts and submits no working credentials. CI runs it when the two public Supabase variables are configured at repository level. Set SCREENSHOT_DIR to capture the welcome screen.

[Compact light layout](docs/screenshots/light-welcome.png) · [Wide dark layout](docs/screenshots/dark-welcome.png)

Set `SKILLBOX_LIVE_CATALOG=1` for the guest test to check the actual public course endpoint, including the empty catalogue when no course has been published. It does not submit a registration.

Run `node tests/web-learning.cjs` with the same setup. The browser test uses isolated accounts, intercepted Auth, REST and Realtime transports, and a temporary database running the SQL migrations. It exercises approval, venue discovery, drafts, enrollment, timed quiz restoration, submissions, grading, class announcements, group discussions and logout. Set `SKILLBOX_LIVE_MAP=1` to check the OpenStreetMap marker and tiles over the network. To recreate both previews, set `SCREENSHOT_DIR` to `.cache/review` for both browser tests and then run `node scripts/showcase.cjs` with the same setting. Live Auth, device push, Storage and email delivery need separate checks.

For the [video renderer](scripts/walkthrough.cjs), set `SKILLBOX_MOVIE_DIR` to the `scenes` folder under `SCREENSHOT_DIR` before running the learning test. Run `node scripts/showcase.cjs`, then `node scripts/walkthrough.cjs` with FFmpeg on PATH or its executable path in `FFMPEG`. Record only test identities. Check a deployed build with `node scripts/hosted-smoke.cjs <Expo URL>`.

## Pilot

From Welcome, open Explore free courses to browse published summaries. Selecting a course takes a guest through sign-in. After confirming your email, choose a unique username and complete your profile. In Profile, apply to teach. After approval, select Check application status. Switch to Coach studio and select Create course. Choose a skill or select Other and enter your own. Save the title and description, add lessons in order, confirm free access, review and publish. Use a different learner account to check discovery and enrollment. Private lessons require enrollment. Use only licensed content.

Learners can pause their account in Privacy. Sync offline notes first. On a fresh sign-in, choose Resume my account to regain access. Profile visibility, leaderboard sharing and push stay off until you turn them back on.

An approved instructor can share a public training venue from the instructor dashboard. Enter decimal coordinates, preview the location, then confirm publication. Open Training map from Home or Explore to find venues by city. The map uses [OpenStreetMap](https://www.openstreetmap.org/copyright) and requires an internet connection. Find nearest coaches requests foreground location on demand and sorts by approximate straight-line distance on the device. Searching by city works without permission. The displayed map area is visible to the tile provider.

## License

Copyright © 2026 SkillBox. All rights reserved.
