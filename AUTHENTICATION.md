# Accounts and recovery

[Configure and verify signup, resend and recovery emails](docs/email-verification.md).

Learner and Coach select the onboarding experience. Neither supplies a privileged role. A new Auth user gets a student profile. Coach applicants submit teaching experience for review. After approval refresh the application status to load the instructor tools.

The app uses Supabase Auth with PKCE and handles the callback in [app/auth/callback.tsx](app/auth/callback.tsx). Use the newest confirmation or recovery email on the device that initiated it. An expired or mismatched link can be replaced. Numeric codes require a template that includes the token. Configure the exact production redirect and SMTP sender described in [deployment](DEPLOYMENT.md).

Native persistence uses SecureStore. The browser uses its local session store. A restore failure offers retry before clearing the local sign-in. TOTP challenges run before profile access. Active session dates are available in Settings. Other-device sign-out prevents future refreshes. Existing JWTs can remain valid until expiry.

Learner pause turns off profile visibility, ranking and push, removes registered devices and leaves progress in place. Sync pending work before signing out. A fresh sign-in after the pause and a verified second factor where configured are required to resume. Administrative suspension takes precedence. Previous sessions stay excluded from policies that check active membership. Deletion requests and permanent erasure are separate. Automated erasure is disabled by default.

Before stable release test on two isolated accounts with real email, app restart, expired links, password reset, second-factor enrollment and recovery, sign-out, offline startup and account switching. The browser fixture cannot prove hosted delivery or native persistence.
