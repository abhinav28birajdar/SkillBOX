# Build and distribution

[Verify SkillBOX](.github/workflows/verify.yml) runs on pushes and pull requests. It installs the lockfile on Node 22, checks formatting, regenerates Expo route types, type-checks, lints, runs unit and local database tests, checks Edge Functions, detects generated type drift, checks dependencies and permissions, scans tracked credential patterns, exports for web, Android and iOS, compiles the bundle verifier and prebuilds Android. Browser tests need the repository’s two public Supabase variables.

[Approved SkillBOX distribution build](.github/workflows/distribution.yml) is manually dispatched against master with an exact verified commit, semantic version and profile. It uses the protected production environment. Select release-apk for installation, production for the Play bundle or ios-distribution for the store profile. The jobs run serially. The build credential belongs in the environment secret EXPO_TOKEN. Keep signing keys in EAS.

A green verification job establishes that its checks passed. It cannot certify email delivery, a physical device, Auth configuration or the contents of a signed build. Follow [deployment](DEPLOYMENT.md) to verify EAS provenance, certificate pins, bundle identity, checksums and the clean install. After publication download the uploaded assets again and compare both hashes. Keep testing builds out of Latest.

The workflow does not apply database migrations, publish a store listing, schedule backups or deploy a public website. A staging project, verified restore, production domain and release owner are still required for those operations.

## Android acceptance

Run `node scripts/verify-android.cjs <artifact-directory>` with the independently approved certificate fingerprints, version codes and SDK paths in [deployment](DEPLOYMENT.md). On each verified archive run `java scripts/InspectClient.java <file> <public-project-url> <publishable-key>`. It checks the embedded JS for the selected backend and looks for known sensitive filenames, credential formats and local test identifiers. These checks cannot detect every secret or runtime behavior.

Use a fresh Android emulator named `SkillBOX_` followed by the first seven characters of the tested commit. Install the verified APK and set ANDROID_HOME, ANDROID_SERIAL and SKILLBOX_QA_AVD to the SDK, emulator serial and AVD name. Run `node scripts/android-guest.cjs`. It restarts the app, uses Android accessibility labels to exercise the signed-out interface and optionally saves guest screens in SCREENSHOT_DIR. It does not enter credentials or clear device data. Complete signed-in, device push and offline testing separately.
