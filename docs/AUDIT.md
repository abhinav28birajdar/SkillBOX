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

Client screens are implemented but unverified unless listed above. The migration is deployed, while the legacy upgrade, CLI history alignment and full hosted policy tests remain outstanding. Disabled routes are explicitly listed in the matrix. Missing work includes complete deep-link restoration, public avatar display, privacy and deletion, OAuth, onboarding tour, full discovery and analytics, course revisions and archives, private downloads, captions, robust upload and cache handling, multi-question timed tests, file assignments, certificate downloads, XP, groups and community moderation, advanced moderation, push delivery, live media, premium tools, policies and complete accessibility and device QA. No real course content was seeded. See [operations](../DEPLOYMENT.md) for required configuration.

## Follow-up verification

[GitHub Actions run 51937237395](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/51937237395) on f44c875 passed install, Prettier, TypeScript, lint, tests, type regeneration, Expo package checks, credential patterns and the three platform exports. Its production audit failed with 10 high and 10 moderate findings. The follow-up upgrades Zod to 4 and pins compatible PostCSS, semver and brace-expansion updates. The security gate remains active.

The fourth migration enabled public verification by opaque certificate ID, member discussions and replies, private study items, lesson bookmarks, support decisions and enrollment notifications. Anonymous requests to posts, study_items and bookmarks returned HTTP 401. A random certificate UUID returned HTTP 200 and null. The isolated database suite checks issuance and revocation, duplicate posts, outsider denial, private library and support requests. The new screens require signed-in device testing. Learning goals are personal plans. The notebook stores source text and never executes it. Summary counts are bounded by query limits and need server aggregation for large cohorts.
