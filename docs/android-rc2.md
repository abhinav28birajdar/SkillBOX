# Android testing release 5.0.0 RC 2

[Download the signed files](https://github.com/abhinav28birajdar/SkillBOX/releases/tag/v5.0.0-rc.2) · [Review source](https://github.com/abhinav28birajdar/SkillBOX/commit/3bd19d36675cf9fb9a3e2860f82c0809ca597263) · [CI results](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53124312731)

This release is for testing and remains outside Latest. Use the APK on a test device. The AAB is the Play distribution bundle. Both identify as com.skillbox.app version 5.0.0.

| Artifact | Version code | Expo build | GitHub signing job |
| --- | ---: | --- | --- |
| APK | 9 | [Release APK](https://expo.dev/accounts/abhinav28birajdar/projects/skillbox-app/builds/85edf1ad-7acd-4c17-aa2e-e20b55352c26) | [53124632628](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53124632628) |
| AAB | 10 | [Production bundle](https://expo.dev/accounts/abhinav28birajdar/projects/skillbox-app/builds/a1e2d5f0-0ccc-4ce4-bb5a-183a9115c762) | [53124642944](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53124642944) |

## What passed

- CI checked formatting, types, platform exports, Android prebuild, Edge Functions, permissions, the database contract and browser flows. The local test suite passed 28 tests. Lint passed with 66 warnings.
- Both files matched the reviewed commit, expected package, build numbers, pinned certificate, bundled JavaScript and Supabase project. The AAB passed bundletool validation. The downloaded release files matched their local SHA-256 checksums.
- A clean Android emulator installed the signed APK. Android System UI blocked the first automated run during boot. After it recovered, the guest retest passed launch, theme persistence, both registration entry points, recovery navigation, all three tour steps, the skill picker, Violin filtering, an offline cold start and catalogue access on reconnection.
- The hosted web preview passed guest navigation, protected deep links, live catalogue lookup and skill filtering in both themes. The initial public catalogue had no published courses. The Expo web callback was added to the Supabase allowlist.
- An isolated browser test exercised application approval, saving a custom subject, publication, enrollment, timed quiz restoration, grading, announcements, group replies, streaks and account pause and resume. Course publication, enrollment and feedback appeared across browser sessions without reloads. The test used a local Realtime transport and the SQL migrations in PGlite. Real OpenStreetMap tiles loaded for a synthetic location.
- The live database reported five activity triggers, Realtime publication, row-level security and no guest read or client insert access to refresh signals. The anonymous API checks passed.

## Open before stable release

1. Configure a verified sender. Check confirmation, recovery, expired codes and session persistence on real accounts. Keep the exact callback for every approved deployment.
2. Use independent learner and approved coach accounts on two devices to verify hosted delivery, uploads, playback, offline recovery, grading and access boundaries.
3. Activate the private push worker and scheduler after configuring credentials. Check notification delivery and account switching on physical devices. Verify the account erasure deployment separately.
4. Validate release rights for the supplied artwork and course materials. The skill directory contains topics. Coaches supply published courses.
5. Complete Apple signing, APNs and device testing before offering iOS distribution. The iOS JavaScript export alone does not validate an archive.

See [deployment](../DEPLOYMENT.md) for configuration and rollback.
