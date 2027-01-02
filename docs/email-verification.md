# SkillBOX email verification

Signup and resend use Supabase Auth. The app never creates its own codes. It checks the supplied code against the original address using the signup verification flow. Recovery uses a separate code purpose. A successful request is not evidence of inbox delivery.

## Configure the hosted project

1. Open [SMTP settings](https://supabase.com/dashboard/project/stvxrheakkrnytwpdpht/auth/smtp) as an owner of SkillBOX. Enable custom SMTP. Supply your verified From address, SkillBOX as sender name, SMTP host, port, username and password from your mail provider. Save the settings. Keep these credentials entirely outside the app, public build variables, Git and support messages.
2. Verify sender authentication in the provider dashboard. Check the provider's sending allowance, suppressions, bounces and delivery logs. Disable link tracking on authentication mail if your templates contain login links.
3. Keep email confirmation enabled. In [Email templates](https://supabase.com/dashboard/project/stvxrheakkrnytwpdpht/auth/templates), edit **Confirm sign up** using the [confirmation HTML](../supabase/templates/confirmation.html) and **Reset password** using the [recovery HTML](../supabase/templates/recovery.html). The codes use `{{ .Token }}`. Set distinct subjects. The local configuration does not update hosted templates.
4. Review [Auth limits](https://supabase.com/dashboard/project/stvxrheakkrnytwpdpht/auth/rate-limits) against the SMTP quota and expected peak. The app shows a one-minute resend countdown per email and purpose. The server controls actual limits and expiration. Never disable verification to work around delivery failures.
5. Keep the mobile redirect `skillbox://auth/callback` and the exact approved HTTPS callback in [URL configuration](https://supabase.com/dashboard/project/stvxrheakkrnytwpdpht/auth/url-configuration) if you use link-based flows. Use a stable production domain with an HTTPS Site URL before general rollout.

[Supabase SMTP requirements](https://supabase.com/docs/guides/auth/auth-smtp) · [Template variables](https://supabase.com/docs/guides/auth/auth-email-templates)

## Prove delivery

- Use a new, authorized test inbox outside the project team. Register from the signed APK or deployed web app. Confirm that the delivery event and actual inbox message agree.
- Wait for the resend countdown. Request exactly one resend. Confirm a second message arrives and enter the newest code only in SkillBOX. Complete the profile and restart. Verify that the account is confirmed in Auth and Home remains available.
- Use a different test identity to verify an expired or incorrect code cannot sign in. Test recovery separately. Record only timestamps, result and sanitized error codes. Never keep codes, passwords or activation URLs.
- For delivery failures, compare Auth logs, provider events and spam folders. A team-only sender error requires custom SMTP. An HTTP 429 requires waiting and reviewing quotas. A link-only message means the hosted template still uses a confirmation link.

## Capacity

Run load tests on a representative staging installation with an authorized SMTP test sink and synthetic identities. Validate delivery and error rates, database and socket utilization, queue delay and response times against the intended peak. The in-memory tests cover subscription sharing and refresh scheduling. They do not measure hosted concurrency. Plan database, email and Realtime quotas separately.
