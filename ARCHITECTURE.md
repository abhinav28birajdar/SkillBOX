# SkillBOX architecture

Expo Router uses the shared AuthProvider, lib/client.ts and types/skillbox.ts. Native sessions use SecureStore. Web uses the Supabase browser adapter. Sign-up and recovery use PKCE and the app callback. OTP verification is available for templates that send a code. Database role checks remain authoritative even if the app has stale profile state.

The app reads profiles created by an Auth trigger. Legacy users and user_profiles are superseded for clean installs. Teacher applications do not grant privileges. The admin RPC checks an active administrator, requires a reason and logs changes. Membership checks run in skillbox_private. Access to tables in the public schema requires explicit grants and RLS. The anonymous verify_certificate RPC exposes a course name and issuance date or revocation status for a known certificate UUID. The private answer table has RLS and no client grant.

Courses have a draft step, free pricing and ordered lessons grouped by module name. Enrollment has a composite key. RPCs serialize lesson addition, booking and assessment. Progress writes use a revision. Article, document and video completion is self-reported, while assessment results come from scoring or grading. Certificates depend on completion of every lesson. They do not attest to identity or viewing duration.

Realtime publishes posts, progress, messages, notifications and live_sessions. Focused screens reload durable state on subscription and foreground. Messages use unique sender and client IDs. Private avatars and course files use path-scoped Storage access. The client requests temporary signed links.

The old database/schema.sql, service wrappers, model declarations, dashboards and demo components remain historical or compatibility code. They are not a second schema to install. They still contain incompatible assumptions. New code must use the generated contract. The type generator introspects the temporary migrated PostgreSQL catalog and does not infer relations or column grants.
