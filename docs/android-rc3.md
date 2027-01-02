# Android testing release 5.0.0 RC 3

[Download the signed files](https://github.com/abhinav28birajdar/SkillBOX/releases/tag/v5.0.0-rc.3) · [Reviewed source](https://github.com/abhinav28birajdar/SkillBOX/commit/7cc40a43b401fd71f6bfcc75e8c4a2fa3d61967a) · [CI results](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53244456276) · [Expo web preview](https://skillbox-abhinav28birajdar--otp.expo.app)

Use the APK on an Android test device. The AAB is the Play distribution bundle. Both identify as `com.skillbox.app` version 5.0.0. RC 3 remains a pre-release while external email delivery and device tests are pending.

| Artifact | Version code | Expo build | GitHub signing job |
| --- | ---: | --- | --- |
| APK | 11 | [Release APK](https://expo.dev/accounts/abhinav28birajdar/projects/skillbox-app/builds/5ab96468-cf2e-4860-8fc6-1c1637947406) | [53244790892](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53244790892) |
| AAB | 12 | [Production bundle](https://expo.dev/accounts/abhinav28birajdar/projects/skillbox-app/builds/42b85169-0f62-4d80-aecb-c70d20c630ca) | [53244799266](https://github.com/abhinav28birajdar/SkillBOX/actions/runs/53244799266) |

## What passed

- The local suite passed 34 tests. CI checked types, database migrations in isolation, browser flows, permissions, Expo exports and Android prebuild. Lint reported 66 warnings and no errors.
- Both builds matched the reviewed commit, pinned signing certificate, package, versions and expected Supabase configuration. The AAB passed bundletool validation. Each public download matched the local file by SHA-256, including the [checksum file](https://github.com/abhinav28birajdar/SkillBOX/releases/download/v5.0.0-rc.3/SHA256SUMS.txt).
- Android System UI briefly stalled while the fresh emulator was starting. After it recovered, the signed APK passed guest launch, theme persistence, role selection, verification help, blank resend rejection, recovery navigation, offline launch and catalogue filtering after reconnecting.
- Both themes on the Expo preview passed guest navigation, route protection, live catalogue filtering, login, resend validation and role selection. Browser signup, recovery and class workflows used isolated test accounts and simulated transports. Template rendering checks used synthetic codes.

## Before a public rollout

1. [Configure and test email](email-verification.md). At review time the hosted project still used the restricted default sender. The repository templates require installation on Supabase. Check confirmation, resend, recovery and persistence with real inboxes. For web links, review the exact HTTPS callback in [deployment](../DEPLOYMENT.md).
2. Test an approved coach and an independent learner on two real devices. Confirm live course updates, private uploads and playback, grading, access boundaries and session restore. Verify remote push delivery and the account erasure deployment separately.
3. Test a representative peak workload in staging. The shared Realtime subscription and refresh scheduling tests measure local behavior only.
