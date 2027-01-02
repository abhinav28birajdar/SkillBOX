# SkillBOX

Learn a skill, find a local coach or teach a class. **Learner** brings together lessons, streaks and practice ideas. **Coach studio** tracks published courses, unique learners and work waiting for a grade. Approved coaches can switch between both dashboards without signing out.

[Install Android RC 3 (APK)](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SkillBOX-v5.0.0-android.apk) · [Open the Expo web preview](https://skillbox-abhinav28birajdar--otp.expo.app) · [Watch the walkthrough (MP4)](https://github.com/abhinav28birajdar/SkillBOX/raw/refs/heads/master/docs/screenshots/skillbox-walkthrough.mp4) · [Browse 240 skills](#find-a-skill)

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
| **Total** | **240** | Across ten categories |

The skill guide runs locally. It matches topics to practice suggestions and helps plan a week of study. Search results and venue listings come from Supabase.

## On Android

![Sign-in, dark mode account selection and the skill directory on the signed Android app](docs/screenshots/android-preview.png)

Screens captured on a clean Android emulator with the signed RC 2 APK. [Compare the web onboarding screens](docs/screenshots/skillbox-preview.png).

## Release status

[Android RC 3](https://github.com/abhinav28birajdar/SkillBOX/releases/tag/v5.0.0-rc.3) is a testing pre-release. Install the [signed APK](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SkillBOX-v5.0.0-android.apk) on a test device. The [signed AAB](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SkillBOX-v5.0.0-android.aab) is for Play distribution. Verify downloads using [SHA-256 checksums](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SHA256SUMS.txt).

[Release notes](https://github.com/abhinav28birajdar/SkillBOX/releases/tag/v5.0.0-rc.3) · [Build checks](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53244456276)

External email delivery, live two-device sessions, private media, remote push and production load testing remain open. The signed Android builds passed signature and package checks. The APK passed guest startup, theme switching, offline launch and catalogue checks on an emulator.

## Email verification

After registration, check the inbox and spam folder for the newest SkillBOX email. Enter the code on **Verify your email**. To request another, wait for the countdown and select **Resend email**. From the login page, choose **Verify an email address** to return. Password recovery uses a separate code. Never share a code with support.

Public signup requires a verified SMTP sender. A project owner can run `pwsh -File scripts/setup-mail.ps1 -SelfTest` offline, then `pwsh -File scripts/setup-mail.ps1` privately to configure Brevo for SkillBOX. Review the script and use a short-lived Supabase access token. Revoke it after setup. Alternatively, enter the sender and SMTP settings directly in Supabase and install the [confirmation](supabase/templates/confirmation.html) and [recovery](supabase/templates/recovery.html) templates. Verify inbox delivery and session persistence before general rollout.

[Terms of use](#skillbox-terms-of-use) · [Privacy policy](#skillbox-privacy-policy)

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

## SkillBOX terms of use

These terms apply when you create an account or use SkillBOX. If you disagree, please do not use the service.

### Your account

Use an email address you control. Keep your password and sign-in codes private. Report suspected account misuse through Support. Sign out on shared devices.

### Learning and teaching

Use course materials for your own learning unless the instructor permits wider use. Do not redistribute lessons, impersonate another person, submit someone else's work as your own or misrepresent a certificate. Completion certificates record activity on SkillBOX. They do not guarantee accreditation, employment or a particular outcome.

You retain your rights to material you contribute. Only share material you have permission to share. By uploading it, you allow SkillBOX to store, process and display it to the intended audience to provide the service. Teaching and publishing require approval. Instructors are responsible for the accuracy and permissions of their course content.

### Community and access

Treat others respectfully. Do not post threats, harassment, spam, illegal content or another person's private information without permission. Do not try to access other accounts or bypass access controls. Use the reporting tools or Support to raise concerns. Administrators may review reports, restrict content or suspend access for misuse. You can ask Support to review a decision.

### Changes and account closure

Features and courses can change or become unavailable. Keep independent copies of important work. You can request account deletion in the privacy settings. Read the SkillBOX privacy policy for details about data use. Contact the SkillBOX team through the in-app Support screen with questions about these terms.

## SkillBOX privacy policy

The SkillBOX team runs this learning service. Use Support in the app for privacy questions. Do not post passwords, sign-in codes, personal documents or private account information in a public issue.

### Information we process

We use account details such as your email, profile, optional photo and role to sign you in, identify you to other participants and manage access. Our authentication provider, Supabase, handles passwords and sessions. Service logs may include network addresses, device details and timestamps.

We store course materials, enrollments, progress, notes, quiz answers, assignments, feedback, bookings and certificates to provide learning and teaching features. We also process messages, group contributions, reports, preferences and support requests. If you opt into device notifications where available, we may use a device token to deliver them. You can manage notifications in device settings.

### Access and sharing

Supabase provides hosted authentication, database, file storage and realtime services. Where enabled, device notifications may use Expo and the device platform's notification service. Links to external sites open services with their own privacy practices.

Instructors can see the course activity and submissions needed to teach and grade. Other participants can see what you share with them. Profile visibility, leaderboard participation and membership affect what others can see. Someone with a certificate link can check its course and issue status. Administrators may review reports, reported messages and support requests to investigate abuse or resolve problems.

### Storage and choices

The app may keep session information, downloaded lessons and pending offline work on your device. Sync pending work before signing out. Removing the app does not close your account.

We retain account and learning records while providing the service. You can update profile details and visibility in the app. To request access, corrections or deletion, contact Support or use Request account deletion in the privacy settings. The team may ask you to verify your identity. A manual request leaves your account active until review is complete. Shared content, security records and backups may persist after closure where needed to preserve other participants' records, investigate abuse or complete backup rotation.

## License

Copyright © 2026 SkillBox. All rights reserved.
