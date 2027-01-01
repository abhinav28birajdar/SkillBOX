# Notifications and reminders

The durable inbox is the source of truth. Focused screens subscribe to database changes and refresh on foreground. A tap resolves the event for the signed-in recipient before navigating. Scheduled device reminders use a separate identifier. Web users can view due reminders in the inbox.

Remote push requires platform credentials, notification permission, opt-in, a registered device and an enabled worker. Android uses the Firebase client for com.skillbox.app and a separate FCM v1 sender credential in EAS. iOS requires APNs. Keep server credentials outside Expo public variables.

The [delivery worker](supabase/functions/deliver-notifications/index.ts) requires `SKILLBOX_WORKER_KEY`, `EXPO_PUSH_ACCESS_TOKEN` and `SKILLBOX_PUSH_ENABLED`. The database switch is `platform_settings.push_enabled`. Configure a protected scheduler and receipt polling as described in [deployment](DEPLOYMENT.md). Do not reuse the CI build token as a worker key.

Validate opt-in, denial, mute, token refresh, two distinct users, logout and account switches. Exercise foreground, background and cold start. Check generic lock screen text and the actual tapped destination. A provider receipt alone cannot confirm device display. Delivery remains unverified until this test passes.
