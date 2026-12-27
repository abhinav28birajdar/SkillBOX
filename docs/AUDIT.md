# SkillBOX integration audit

The starting master was 20c3e3c626b8f87d9087540a1cf1c46824a7cf86 on both the supplied GitHub URL and the checkout's Skill_BOX origin. No remote tags were returned. The primary checkout contained six tracked edits and additional untracked routes and services. They were left separate. The existing feat/skillbox-supabase-production worktree contained an uncommitted foundation migration, test, inventories and partial dependency upgrade. This work continues that branch. No tracked AGENTS.md was found.

[Inventory](inventory.md) lists the 357 baseline paths. [Route matrix](routes.md) records baseline static markers and consolidation for 128 original files plus new paths. Static references are evidence for review, not proof that every entry point works. The original README's performance, scalability and platform claims were unsupported.

| Area | Baseline | Current evidence |
|---|---|---|
| App and tooling | Expo app 4.0.0, package 5.0.0, placeholder EAS ID, no native counters, duplicate case-only Theme file, TS5103, missing buttons, 71 lint errors | App aligned to existing package 5.0.0 for development. Release version and store build counters unverified. SDK 54 retained. Fixed the case collision, missing imports, removed ambient any modules, upgraded compatible native packages and FlashList. |
| Auth | Multiple clients, runtime configuration, mock OTP and reset, user-controlled role fallback | Shared client and provider, profile trigger, PKCE and OTP screens. External email and device session persistence untested. |
| Schema | Broken profile parents and conflicting enrollment, messaging, class and counter contracts | Clean database only. SQL editor counted zero public tables before migration and 20 RLS tables after the initial transaction and 23 after the community migration. Auth settings returned 200 with confirmation enabled. Anonymous profile and catalog requests returned 401. |
| Learning | Example dashboards, timer publication, fixed lesson and grade | Database-backed draft, course, free enrollment, player, text assignments, one-question quizzes, notes, progress and certificates. No independent device playback or verified content. |
| Communication | Conflicting thread models and simulated bookings | Participant-only history, retry IDs, read position, inbox, class scheduling and seat RPCs. No push delivery or video admission. |
| Security | Tracked .env contained a service-role JWT claim | Removed from branch index, local copy retained. History unchanged. Rotation and security review required. |
| Distribution | No profiles or CI | EAS profiles and verification workflow added. No signed artifacts, store submission or release. |

## Test evidence

Windows baseline npm ci completed. Expo Doctor first reported dependency mismatch and later passed 18/18. The dependency check passed. TypeScript initially reported 156 errors after removal of the invalid deprecation setting. The corrected source passed tsc --noEmit. The initial export built web, Android and iOS bundles. No long legacy environment values were found by byte comparison. Browser navigation on the local export verified welcome, empty signup rejection, sign-in to forgot password, signed-out admin redirect and invalid callback recovery. These checks preceded the final callback and dependency edits.

npm test exercises three ThemedText cases using a React server renderer with a native text adapter and an isolated PostgreSQL journey with synthetic auth and storage. It covers role injection, approval, hidden drafts, publishing, private objects, duplicate enrollment, stale writes, scoring, grade access, completion, messaging retries, unrelated users, seat exhaustion and suspension. It does not test concurrent network clients, provider delivery or physical devices.

## Remaining gates

Client screens are implemented but unverified unless listed above. The migration is deployed, while the legacy upgrade, CLI history alignment and full hosted policy tests remain outstanding. The matrix identifies capability limits for the 22 replaced screens. Missing work includes cross-launch return links, verified account erasure, OAuth, full discovery and analytics, course revisions, offline cold start and queued synchronization, multi-question timed tests, device validation of private attachments, group moderation, push delivery, live media, premium tools, policies and complete accessibility and device QA. No real course content was seeded. See [operations](../DEPLOYMENT.md) for required configuration.

## Follow-up verification

[GitHub Actions run 51937237395](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/51937237395) on f44c875 passed install, Prettier, TypeScript, lint, tests, type regeneration, Expo package checks, credential patterns and the three platform exports. Its production audit failed with 10 high and 10 moderate findings. The follow-up upgrades Zod to 4 and pins compatible PostCSS, semver and brace-expansion updates. The security gate remains active.

The fourth migration enabled public verification by opaque certificate ID, member discussions and replies, private study items, lesson bookmarks, support decisions and enrollment notifications. Anonymous requests to posts, study_items and bookmarks returned HTTP 401. A random certificate UUID returned HTTP 200 and null. The isolated database suite checks issuance and revocation, duplicate posts, outsider denial, private library and support requests. The new screens require signed-in device testing. Learning goals are personal plans. The notebook stores source text and never executes it. Summary counts are bounded by query limits and need server aggregation for large cohorts.

## Engagement migration and follow-up

The SkillBOX dashboard returned 33 RLS-enabled public tables after the fifth transaction. The public client received 401 on 15 protected tables and two RPCs. Run `node --env-file=.env.local scripts/verify-anonymous.mjs` to repeat these limited checks. The migration adds opt-in ranking, completion awards, groups, preferences, reminder collection, invitation redemption, instructor video permission, publishing controls and tighter file policies. The isolated test now covers confidential rows, blocked and muted messages, one-time rewards, invitation replay, group isolation, administrator publishing controls and referenced file access.

[Push verification](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/51958973680) and [PR verification](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/51958979049) passed at e605bc7. Both full and production dependency audits returned zero known vulnerabilities locally. SDK 54 uses a narrow postinstall adapter for patched image-size and query-string dependencies. Retest web navigation, media resolution and native builds on each dependency upgrade. Expo exports are bundles only. Chrome checked guest navigation from /groups to welcome, signup validation and navigation through sign-in to recovery before the latest routing edits.

The next changes add certificate HTML export on web and native PDF sharing, signed public avatar display, in-session return paths, local device alerts, other-session sign-out and a support ticket for deletion review. No automatic account erasure occurs. Instructor-approved mobile videos have a 24-hour cache window in an existing session. Test expiry, connectivity changes, revoked enrollment and logout on physical devices before enabling distribution. Local alerts are per device and generic. A remote delete cannot cancel an already scheduled offline alert immediately. Classroom, revenue and AI routes expose scheduling, free enrollments and lesson text search respectively. No external media, paid entitlements, AI responses or push delivery are claimed.

## Native permission review

Both [push](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/51959991837) and [PR](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/51959998007) checks passed on bd9ce65. The subsequent cleanup removes orphaned camera, motion, biometric, simulated tutor and duplicate playback components along with expo-av, expo-face-detector, expo-camera, expo-local-authentication and expo-sensors. The routed player uses expo-video and profile capture uses expo-image-picker. CI now inspects generated Expo permission declarations. Final merged native manifests still require inspection on the signed binaries. Account password changes reauthenticate with the current password. Test with a disposable confirmed account before rollout.

## RPC isolation

The sixth transaction placed 21 privileged implementations in skillbox_rpc and retained permission-checked invoker functions in public. Keep both skillbox_rpc and skillbox_private outside the exposed schema list. The hosted SQL check counted zero client-executable public definer functions. A fresh Security Advisor scan showed zero errors, warnings and suggestions. The anonymous API check after deployment returned 406 for both internal schemas and 401 for 17 restricted endpoints. The public verifier returned HTTP 200 and null for an unknown credential. Authenticated client workflows still require pilot accounts.

## Learning controls

The seventh transaction returned 34 protected public tables and confirmed private attachment storage. Security Advisor refreshed with zero errors, warnings and suggestions. The database boundary test includes course archive and enrollment continuity, private answer drafts, deadline controls, booking reminder updates, per-recipient unread counts, file visibility and repeated sends. The client includes a welcome tour, role guidance, category recommendations, recent searches, directory, rescheduling, manual attendance, reporting and attachment controls. Signed-in device testing is outstanding. File selection uploads before submission. Abandoned attachments may remain private in storage and need a retention job. Direct message history currently loads in increments up to the API row cap. Class reminders use the inbox. They do not start video or infer attendance.

## Guest web verification on fd06a9f

Both GitHub runs 52070950506 and 52070954589 passed. A clean three-platform Expo export with public project settings was exercised using Chrome on Windows via the command in README. The 360 × 760 light and 1100 × 760 dark runs both passed the tour, learner signup validation, missing login password, empty recovery email, malformed callback, malformed certificate and guest guards for groups and admin. Screenshots are under docs/screenshots. This did not exercise authenticated accounts, provider redirects, email delivery or native applications.

## Later integration changes

The app now includes conditional Google and Apple entry points, native offline launch with an unexpired session, queued playback checkpoints, notification history, reminder selection, device appearance and configured policy links. These supersede the corresponding implementation gaps in the earlier audit. Provider enablement, native execution, offline note replay and owner approval of policies are outstanding. The two-learner verification script has synthetic tests only.

## December 27 integration verification

The SQL editor returned 35 RLS-enabled public tables, six new functions and false for authenticated access to prepare_erasure after migrations 8–10. A connection interruption during migration 11 was followed by a read-only count of zero new policies. The retry returned three policies. Security Advisor then showed zero errors, warnings and suggestions. These checks cover database configuration only. The deletion function remains gated for a separate disposable-account pilot.

The PGlite journey now exercises offline note idempotency, post and message report permissions, moderation and attachment revocation, quiz expiry and duplicate grading, private keys for answers, and staged deletion of a synthetic learner. The Node suite also checks mismatched deletion identities, stale password confirmation and cross-account file paths. Native devices, hosted learner accounts and provider delivery remain unverified.
