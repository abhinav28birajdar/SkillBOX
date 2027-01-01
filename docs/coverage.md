# SkillBOX screen coverage

This index maps the requested page numbers to the current interface. Some functions share a screen or use an inline state. Routes without a tab prefix are Expo paths. The index records implemented entry points and known gaps. It does not certify device or production behavior. Administrator items 120–132 are outside this update.

See the [browser scenarios](../tests/web-learning.cjs), [guest checks](../scripts/web-smoke.cjs) and [database tests](../tests/database.test.mjs) for the exercised paths. The earlier [route audit](routes.md) records the baseline.

| No. | Requested page | Entry | Scope |
|---:|---|---|---|
| 1 | Home / Landing Page | `/welcome` | Tour, registration, sign-in, guest courses and help |
| 2 | Explore Skills | `/browse`, `/skills` | Guests see published summaries. The personal library requires sign-in |
| 3 | Browse Courses | `/browse`, `/explore` | Published free courses |
| 4 | Course Details | `/courses/[id]` | Sign in for curriculum, reviews and enrollment |
| 5 | Instructor Profile | `/profile/[id]` | Signed-in members can view details shared by the instructor |
| 6 | Categories | `/skills` | Ten categories, 240 skills and custom published subjects |
| 7 | Search Results | `/browse`, `/explore`, `/creators` | Course search and instructors by category. No general user search |
| 8 | About Us | `/settings/about` | Available from Help without sign-in |
| 9 | Contact Us | `/help`, `/support` | FAQs are public. Sign in to submit a ticket |
| 10 | FAQ | `/help` | Expandable topics |
| 11 | Terms & Conditions | `/welcome`, `/settings/about` | Approved GitHub Terms link |
| 12 | Privacy Policy | `/welcome`, `/settings/about` | Approved GitHub Privacy link |
| 13 | Sign Up | `/signup` | Account intent is separate from instructor approval |
| 14 | Login | `/login` | Email and password |
| 15 | Email Verification | `/verify-email`, `/auth/callback` | Hosted mail delivery still needs verification |
| 16 | OTP Verification | `/verify-email` | Numeric code needs the corresponding Supabase email template |
| 17 | Forgot Password | `/forgot-password` | Recovery email |
| 18 | Reset Password | `/reset-password` | Requires valid recovery proof |
| 19 | Change Password | `/settings/privacy` | Password change |
| 20 | Two-Factor Authentication | `/settings/security` | Authenticator setup and sign-in challenge |
| 21 | Session Expired | Root session guard | Restore errors offer retry. Expired sign-in returns to authentication |
| 22 | Account Recovery | `/forgot-password`, `/auth/callback` | Recovery and invalid-link handling |
| 23 | Welcome Screen | `/welcome` | Three introduction panels |
| 24 | Choose Your Role | `/role-selection` | Learner or Coach |
| 25 | Personal Information | `/profile-setup` | Initial profile and username |
| 26 | Select Interests | `/settings/preferences` | Interests |
| 27 | Select Skills | `/settings/preferences` | Skills to learn |
| 28 | Skill Level | `/settings/preferences` | Learning level |
| 29 | Learning Goals | `/settings/preferences` | Learning goals |
| 30 | Daily Learning Target | `/settings/preferences`, `/learning/study-timer` | Daily minutes and focus timer |
| 31 | Learning Preferences | `/settings/preferences` | Study plan and course language |
| 32 | Notification Permission | `/settings/notifications` | Mobile device permission and push opt-in require configured delivery |
| 33 | Onboarding Complete | `/settings/preferences` | Completion panel |
| 34 | Dashboard | `/home` | Signed-in dashboard |
| 35 | My Learning | `/learning` | Enrolled courses and coursework |
| 36 | Continue Learning | `/home`, `/courses/[id]` | Resume a course |
| 37 | Explore | `/explore` | Course filters and search history |
| 38 | Skill Library | `/skills` | Discovery categories |
| 39 | My Skills | `/skills` | Courses with certificates |
| 40 | Learning Paths | `/learning-paths` | Personal goals only. No prerequisite graph |
| 41 | Bookmarks | `/bookmarks` | Saved lessons |
| 42 | Recently Viewed | `/skills` | Recent course history and clearing |
| 43 | Recommended For You | `/skills` | Matches interests and language |
| 44 | Trending Skills | `/skills` | Review counts in a bounded sample |
| 45 | New & Featured | `/skills` | New courses. No editorial featured queue |
| 46 | Course Overview | `/courses/[id]` | Overview and enrollment |
| 47 | Course Curriculum | `/courses/[id]` | Summary before joining and lesson access after enrollment |
| 48 | Video Learning Player | `/lessons/[id]/video` | Private player and speed controls |
| 49 | Reading Material | `/lessons/[id]/video` | Article view |
| 50 | Lesson Resources | `/lessons/[id]/resources` | Attached resources |
| 51 | Course Discussion | `/forums` | Course discussions |
| 52 | Course Q&A | `/forums`, `/instructor/qa` | Questions and replies |
| 53 | Assignments | `/assignments` | Assignment history and submission status |
| 54 | Quizzes | `/lessons/[id]/quiz` | Timed assessment and recovery |
| 55 | Quiz Results | `/assignments`, `/lessons/[id]/quiz/results` | Attempts and results |
| 56 | Course Progress | `/progress` | Progress and statistics |
| 57 | Course Completion | `/learning`, `/courses/[id]` | Completed status |
| 58 | Certificate | `/certificates`, `/verify/[id]` | Certificate and public lookup |
| 59 | Notes & Highlights | `/lessons/[id]/notes` | Timestamped notes. No text-range highlighter |
| 60 | Learning History | `/assignments`, `/progress`, `/skills` | Assessment results, progress and recent courses |
| 61 | My Profile | `/account` | Profile overview |
| 62 | Edit Profile | `/profile/edit` | Dedicated editor |
| 63 | Profile Picture | `/profile/edit` | Camera or photo selection. Device and Storage verification pending |
| 64 | Personal Information | `/profile/edit` | Name, bio and username |
| 65 | My Skills | `/profile/edit`, `/skills` | Skills and earned courses |
| 66 | My Achievements | `/achievements` | Awards |
| 67 | My Certificates | `/certificates` | Issued certificates |
| 68 | Learning Statistics | `/progress` | Learner statistics |
| 69 | Social Connections | `/connections` | Followers and following |
| 70 | Public Profile Preview | `/profile/[id]` | Visibility-aware profile view |
| 71 | Account Settings | `/settings` | Account navigation |
| 72 | Personal Details | `/profile/edit` | Details editor |
| 73 | Email Settings | `/settings/security` | Email change needs mail delivery |
| 74 | Phone Number | `/settings/security` | SMS needs a configured provider |
| 75 | Password & Security | `/settings/security` | Security and session controls |
| 76 | Change Password | `/settings/privacy` | Password change |
| 77 | Two-Factor Authentication | `/settings/security` | Authenticator factors |
| 78 | Active Sessions | `/settings/security` | Active session dates and other-device sign-out |
| 79 | Login History | `/settings/security` | Active session starts only. No historical login audit |
| 80 | Connected Accounts | `/settings/security` | Linked identities. No new external provider configured |
| 81 | Privacy Settings | `/settings/privacy` | Visibility and ranking |
| 82 | Notification Settings | `/settings/notifications` | Inbox and push preferences |
| 83 | Language Settings | `/settings/preferences` | Course language only. Interface is English |
| 84 | Appearance | `/settings/appearance` | System, light and dark |
| 85 | Accessibility Settings | `/settings/appearance` | Text size and high contrast |
| 86 | Delete Account | `/settings/privacy` | Support request. Automated erasure is disabled pending verification |
| 87 | Deactivate Account | `/settings/privacy` | Learner pause with fresh sign-in to resume |
| 88 | Notifications Center | `/notifications` | All and unread alerts |
| 89 | Notification Details | `/notifications` | Tap to open the authorized destination |
| 90 | Messages | `/messages` | Conversations |
| 91 | Chat | `/messages/[threadId]` | Thread messages |
| 92 | Announcements | `/announcements` | Instructor posts for course members |
| 93 | Support Inbox | `/support` | Own ticket history |
| 94 | Community Feed | `/feed` | Member activity |
| 95 | Create Post | `/forums`, `/groups` | Course or group posting |
| 96 | Post Details | `/forums`, `/groups` | Select a topic in context |
| 97 | Comments | `/forums`, `/groups` | Replies |
| 98 | Groups | `/groups` | Study groups |
| 99 | Group Details | `/groups` | Selected group |
| 100 | Members | `/members` | Privacy-aware group directory |
| 101 | Leaderboard | `/leaderboard` | Opt-in ranking |
| 102 | Events | `/classes`, `/classes/[id]` | Scheduled sessions and reservations |
| 103 | Instructor Dashboard | `/instructor/dashboard` | Approved coaches can switch workspaces and review class totals |
| 104 | Create Course | `/instructor/courses/create` | New draft |
| 105 | Edit Course | `/instructor/courses/create` | Continue a draft |
| 106 | Course Management | `/instructor/dashboard` | Draft and published courses |
| 107 | Upload Lessons | `/instructor/courses/create` | Curriculum editor |
| 108 | Student Management | `/instructor/students` | Course learners |
| 109 | Assignment Review | `/assignments`, `/instructor/students` | Submission review and grading |
| 110 | Instructor Analytics | `/instructor/course-insights` | Course metrics |
| 111 | Earnings | `/instructor/revenue` | Free enrollment only |
| 112 | Payout Settings | No provider | Payout settings remain unavailable |
| 113 | Help Center | `/help` | Support topics |
| 114 | Support Tickets | `/support` | Submit and track tickets |
| 115 | Ticket Details | `/support` | Own ticket body, identifier and status |
| 116 | Report a Problem | `/support` | Report category |
| 117 | Feedback | `/feedback`, `/support` | Feedback category |
| 118 | Report User | `/profile/[id]`, `/support` | Report a user |
| 119 | Report Course | `/courses/[id]`, `/support` | Report a course |
| 133 | 404 Not Found | `/+not-found` | Missing route fallback for members |
| 134 | 403 Forbidden | Root role guard | Access restricted with Profile and Home actions |
| 135 | 500 Server Error | Root error boundary | Render fallback and retry, plus per-request error states |
| 136 | Maintenance Page | Root availability | Service maintenance and retry |
| 137 | Offline Page | Root session guard, `/downloads` | Offline native media within its access window |
| 138 | Loading / Skeleton States | Shared UI | Reduced-motion-aware loading skeletons |
| 139 | Empty States | Shared screens | Context-specific empty lists and actions |
| 140 | Update Required | Root availability | Version comparison and official release link |
