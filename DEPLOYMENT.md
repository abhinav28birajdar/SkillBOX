# SkillBOX operations

## Database

The new Free project was empty before the initial transaction. The first seventeen SQL files under `supabase/migrations` through `20270101093000_activity_updates.sql` were applied through the SQL editor. The CLI history has not been reconciled. Do not replay them on this database. Verify the live definitions against the files, back up schema and data and reconcile migration history before the next CLI push. Never reset a hosted project. For a local Docker environment run `npx supabase start`, then `npx supabase db reset --local`. The automated PGlite suite supplies synthetic identities and Storage tables in memory only.

Run `node --env-file=.env.local scripts/verify-anonymous.mjs` to check the configured project with the public key. Only the public certificate lookup, filtered course summaries and availability information are intended for guests. A trusted operator can set `platform_settings.maintenance` or `minimum_version` in the dashboard. The initial values are false and 0.0.0. The UI checks on launch, foreground, retry and every five minutes while active. These controls guide clients and do not enforce database access. Set a minimum only after all supported platforms have an accessible verified upgrade.

For an older deployment, first export identities, grants, course owners, enrollments and Storage metadata. Restore a backup in isolation. Reconcile identity conflicts and compare counts before any switch. An upgrade script is outstanding. The foundation intentionally refuses legacy tables. On regression stop writes, roll back the application to its previous compatible backend and restore the verified backup into an isolated project before switching. Do not delete the original.

A trusted owner should verify the intended administrator in Auth and run this once in a private SQL editor after replacing the UUID. Confirm exactly one returned row. No role should be derived from user metadata.

```sql
update public.profiles p set role='admin'
from auth.users u where u.id=p.id and p.id='<verified-uuid>'::uuid
and u.email_confirmed_at is not null and not p.suspended and p.role='student'
returning p.id,p.role;
```

## Configuration and verification

| Owner | Setting and action | Verification |
|---|---|---|
| Supabase owner | Rotate the previously tracked service-role credential in the issuing project. Check logs and dependent deployments. The new project used a dashboard-generated database password. Reset through project settings if direct access is needed. | Retired credentials no longer work. No secrets in tracked files. |
| Auth operator | Keep confirmation enabled. The allowed callbacks include skillbox://auth/callback, http://localhost:8081/auth/callback and https://skillbox-abhinav28birajdar--l0vkey47ca.expo.app/auth/callback. Before using email links on the RC 3 preview, add the exact redirect `https://skillbox-abhinav28birajdar--otp.expo.app/auth/callback` in [URL configuration](https://supabase.com/dashboard/project/stvxrheakkrnytwpdpht/auth/url-configuration). The default Site URL was still http://localhost:3000 at review. Set the production Site URL and allow its exact callback after domain approval. Retire the preview callback when that deployment is removed. [Configure verified SMTP and install the code templates](docs/email-verification.md). | Test external mail, expired and reused links, closed-app recovery and resend limits. |
| Auth operator | Default templates send links. With SMTP, a confirmation body may include `<a href="{{ .ConfirmationURL }}">Confirm SkillBOX</a>` and `{{ .Token }}`. Use the corresponding recovery link and token in Reset password. | Test both methods on independent disposable accounts. |
| Expo owner | Use [@abhinav28birajdar/skillbox-app](https://expo.dev/accounts/abhinav28birajdar/projects/skillbox-app). Keep the EAS project ID in app.json, the production environment and GitHub in sync. Use the two public Supabase values and approved policy links from .env.example and project settings. Set EXPO_TOKEN only in a protected CI environment if needed. | Confirm owner and package, remote build numbers, quotas and run npm run check:release with settings exported. |
| Android owner | Keep the original com.skillbox.app Android signing key in EAS. The SHA-256 certificate fingerprint is `3011596eab3edb57510f376dc2a5ed74bdfea855257f56b0cb9cf1b07a858d3b`. Verify it against APK_CERT_SHA256 and AAB_CERT_SHA256 in the production environment before distribution. Keep the Android FCM v1 credential separate from the signing key and follow the push pilot below. | Compare signing certificate, package com.skillbox.app and update compatibility on a clean device. |
| Apple owner | Supply team, App ID com.skillbox.app, signing certificate, distribution profile, APNs and App Store Connect access. | Validate signed archive and distribute privately through TestFlight. |
| Product owner | Review changes to the approved [terms](docs/TERMS.md) and [privacy policy](docs/PRIVACY.md). Confirm support, retention, initial administrator, courses and meeting provider. | Confirm public content rights and complete the two-account pilot. |

The two Edge Functions require separate activation and verification. Do not enable live calls, commerce or AI until their providers, access controls and tests exist. The dashboard initially showed 500 MB database, 1 GB Storage and 5 GB egress. The lesson bucket enforces 50 MB per object. A 40 MB lesson played 100 times consumes about 4 GB before caching. Measure actual usage before scaling.

## Distribution gates

Host the single-page web export with a fallback to index.html. After all gates pass use `eas build -p android --profile release-apk`, `eas build -p android --profile production` and `eas build -p ios --profile ios-distribution`. Confirm the tested commit, version and release environment. Validate APK with apksigner, AAB with bundletool and jarsigner, iOS signing and installation on eligible devices. Check offline launch without Metro, backend access, permission denial, multi-account privacy and notification delivery. Compute SHA-256 checksums and compare against downloads before announcing a release. Never attach restricted iOS builds to public releases.

## Protected manual builds

Before dispatch, restrict the GitHub production environment to master and require a trusted reviewer. Set EXPO_OWNER, EXPO_PUBLIC_EAS_PROJECT_ID, EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY as environment variables and EXPO_TOKEN as a secret. Configure the matching owner and public values on EAS. After review and merge, run Approved SkillBOX distribution build once per desired profile with the complete master SHA and approved version. It checks the verification job, builds with remote credentials and waits for EAS. Both Android profiles ran successfully for [RC 3](docs/android-rc3.md). The workflow signs builds. Publication is a separate manual step. Stable distribution requires signing, installation, real-account testing and checksum verification.

## Sign-in and offline playback

Google and Apple sign-in controls use the public Auth provider configuration. Both were disabled during the hosted check. Enable each only after configuring its consent page, client credentials and Supabase callback with the provider. Verify first login, existing email linking, denial, cold start and sign-out on each target. Signup and recovery email state is held in memory. A restarted flow may require entering the email address again.

Downloaded video playback is restricted to the account folder and cache lifetime. The offline fallback also requires an unexpired local session. Exercise airplane mode, expiry, account change and competing online playback on actual devices. A revision conflict preserves the local position until the learner chooses to use the cloud save. Theme, text and contrast preferences are device-wide.

## Android artifact checks

Use a fresh directory containing SkillBOX-v5.0.0-android.apk and SkillBOX-v5.0.0-android.aab from the reviewed commit. Verify EAS provenance separately. Use JDK 17 or newer. Set ANDROID_BUILD_TOOLS to the installed SDK build-tools version directory. Set BUNDLETOOL_JAR to the official standalone jar and BUNDLETOOL_SHA256 to an independently approved digest. Source APK_CERT_SHA256 and AAB_CERT_SHA256 from trusted signing records, never from the submitted files. Set APK_VERSION_CODE and AAB_VERSION_CODE from the corresponding EAS build records. Remote counters can differ.

Run `node scripts/verify-android.cjs <directory>`. The script checks the Android signature, signer pins, JAR entries, version, package, bundle structure, debug flags and embedded JavaScript. It refuses to overwrite SHA256SUMS.txt. The verifier assumes a single signer per artifact. Test installation and update, permission recovery, backend sign-in, media and offline launch separately. After authorized publication, download both files anew and compare them with the original retained checksums.

## Approved policy links

Configure EXPO_PUBLIC_TERMS_URL and EXPO_PUBLIC_PRIVACY_URL with separate public HTTPS links to reviewed policy documents in the GitHub production environment and the matching EAS environment. Use direct links without credentials, queries or expiring tokens. Check the documents, support contact, deletion process, audience and effective date on every platform before release. The release check validates link format only. The pilot flags unconfigured documents.

## Hosted learner pilot

Use two dedicated confirmed test learners with separate accounts in the intended SkillBOX project. For each, enroll, save a timestamped note, record playback progress, submit an assignment, change an inbox preference and receive an inbox notification. Provide short-lived access tokens from these sessions only as SKILLBOX_LEARNER_A_TOKEN and SKILLBOX_LEARNER_B_TOKEN through a private process environment. Do not paste them in chat, store them in Expo variables or commit them. Run `node --env-file=.env.local scripts/verify-learners.mjs` and clear the temporary variables. The script only reads identity, role, status and ownership fields. It requires positive controls on both sides before reporting success and treats missing rows as inconclusive. Storage, teacher access, messaging and device checks remain separate.

## Learner erasure pilot

The new deletion path is disabled by default. Keep both switches off until the product owner approves the following proposed retention behavior and an isolated disposable-account pilot passes.

* Only active password learners may start. Privileged accounts, suspended accounts, shared course or group owners and open linked content reviews require manual handling. The service freezes the account before clearing files. An interrupted freeze permits retry for that same user.
* Delete profile, Auth identity, notes, study records, awards, certificates, bookings, submissions, authored messages, group posts, uploads and personal preferences. Replace forum contributions with anonymous tombstones to preserve replies. Close direct conversations and retain the other participant’s work. Security audit records, unrelated users’ text, provider logs, backup retention and manual support evidence require owner review. This is not a legal retention determination.
* In a separate Supabase test project apply the schema in order, deploy with `supabase functions deploy delete-account --project-ref <test-ref>`, and provision the built-in URL, anon and service role settings only on the function host. Configure SKILLBOX_ERASURE_POLICY as learner-v1 there and EXPO_PUBLIC_ENABLE_ERASURE as true only in a test client pointed at the same test project. Verify JWT gateway configuration matches the project's signing keys. The function also validates both sessions using Auth.
* Test cancellation, wrong password, stale proof, a different account, suspended status, group ownership and interrupted file cleanup. Verify two separate sessions for the same identity with password authentication within five minutes. Type DELETE. Confirm the user is absent from Auth, all owned files are gone, no session can read data, local alerts and caches are gone and unrelated work survives. Repeat the partial cleanup case. Check every device separately. The registration and delivery tables cascade from the learner profile.
* If cleanup fails, inspect restricted function logs and ownership without recording tokens. Retry from Account unavailable. Escalate shared ownership, holds or permanently inaccessible accounts to the project owner. Do not reactivate partially erased accounts or replay an old backup into production. Keep support requests available for other account types.

## Notes, reports and assessments

Migrations 8 through 11 ran in the dashboard in two transactions. Inspect the live state before any CLI history repair. Do not replay the migration files. Keep skillbox_private and skillbox_rpc outside the exposed REST schemas. The private quiz and receipt tables deny direct access. The definer functions enforce course membership, administrative authority and learner ownership.

Offline notes are append-only. Each local operation has a UUID. A server receipt prevents duplicate inserts or resurrection after deletion. The app saves pending notes with their owner's downloaded video. Close playback with Downloads open and reconnect to replay. Cache eviction, file deletion, expiry or logout can discard unsynced notes. Verify interrupted saves, duplicate delivery and two accounts on physical devices. Existing online notes remain in the lesson.

Quizzes created through the new instructor editor support 1–30 questions, 2–8 options each and either 0 for untimed or 1–180 minutes. Three attempts are allowed. All questions must be correct. Server time decides the deadline. Expiry grades the last saved responses on the next quiz request, including a return to the quiz after leaving the app. The history records the correct count and expiry. Earlier one-question quizzes retain their grading flow.

Report a forum post, group post or direct message as a different authorized member. Review its text in Admin → Moderation. Confirm with a reason. Verify the original body is no longer returned to participants and fresh attachment reads are denied. Already issued signed URLs may remain valid until expiry. Restricted evidence and unreferenced uploads need a retention schedule before public rollout.

## Push delivery pilot

Push is off by default. Migration 12 adds private session-bound installations and a delivery queue. Only the service role can claim jobs and record provider results. Device opt-in requires native credentials and the matching EAS project. Quiet hours use the device timezone saved by the user. The application stores a random installation ID in SecureStore and uses the public Auth session for enrollment. Sign-out removes the binding, and the worker also removes invalidated sessions. An Android notification channel and iOS permission are requested on explicit opt-in.

1. The Android client is registered in Firebase project `skillbox-deffb`. In the EAS production environment, set `GOOGLE_SERVICES_JSON` as a file for `com.skillbox.app`. For a local Android prebuild use a file path in that variable or the ignored `.cache/firebase/google-services.json`. Use the Firebase Android client download here. The separate FCM v1 service account key belongs only in EAS credentials for the matching application. Production Android builds reject a missing or mismatched client file. For iOS, configure APNs separately. Build with EXPO_PUBLIC_EAS_PROJECT_ID. Verify Expo enhanced push security and provision an authorized push access token.
2. Deploy with `supabase functions deploy deliver-notifications --project-ref <test-ref>`. Set EXPO_PUSH_ACCESS_TOKEN, SKILLBOX_WORKER_KEY (a random secret of at least 32 characters) and SKILLBOX_PUSH_ENABLED=true only in the worker secrets. Leave the service role secret on the function host. Never put a worker secret in Expo variables, SQL history or Git.
3. Configure an authenticated scheduler such as Supabase Cron with Vault and pg_net. POST to the project's /functions/v1/deliver-notifications every minute using gateway authentication and the private x-worker-key header. The HTTP request cannot specify users, text or destinations. Each request claims up to ten jobs. Watch free-tier function quotas before enabling a schedule.
4. After reviewing the environment, enable only the test project with `update public.platform_settings set push_enabled=true where singleton`. Verify opt-in, muted threads, denied permissions, foreground and cold-start behavior on two physical devices and an account switch. Confirm generic lock-screen text and membership checks on tap. Confirm invalid device removal and ticket reconciliation. Provider receipts indicate acceptance by the downstream provider, not display on the device.
5. Review unknown delivery states manually. Network timeouts during a send do not trigger an automatic duplicate. Explicit throttling and pending receipt lookups use bounded backoff. Stop the scheduler and turn both switches off for rollback. Keep production disabled until physical delivery, credential rotation, operational review and retention approval are complete.
