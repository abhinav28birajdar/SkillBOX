# Security and privacy

Report a concern privately through Help → Contact support. Include only the affected area, time and steps. Avoid public issues containing private account data, signed URLs, keys or class material. Never send passwords, verification codes or authenticator setup keys.

## Access boundaries

- Only the public project URL, publishable key, policy URLs and public identifiers belong in a client build. Keep service credentials, database passwords, worker keys, signing material and OAuth secrets out of Git and Expo public variables.
- Keep the exposed API limited to intended public objects. Check grants, RLS, role changes, verified-factor enforcement and ownership in SQL. Validate membership again before opening a notification destination. Keep the private schemas out of the Data API.
- The guest catalogue intentionally exposes published title, short description, language, difficulty, category and course ID. Do not put personal details in those fields. Guests cannot read the underlying tables.
- A learner pause does not remove contributions or disable the Auth identity. It restricts app access and requires a newer session to resume. A cached media file can remain usable within its offline access window on another device.

## Response procedure

1. Preserve the timestamps and affected record identifiers privately. Avoid copying private request bodies.
2. Identify the affected project, account, release and credential. Disable compromised access and rotate exposed credentials at the issuer. Update dependent secret stores and redeploy affected services.
3. Review Auth, database, Storage, worker and deployment activity. Validate recovery in isolation and follow the owner’s notification process.
4. Run the [policy suite](tests/database.test.mjs), [guest checks](scripts/verify-anonymous.mjs) and signed-in tests for the affected boundaries. Document residual risk and the owner’s resolution.

The prior audit identified a historically tracked privileged credential. The issuer must verify rotation. Removing a file from the current tree cannot revoke a credential. Automated checks cover selected patterns and policies. No independent security audit or full hosted policy test has been completed.
