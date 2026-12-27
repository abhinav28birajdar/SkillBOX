# Route inventory

Static evidence at 20c3e3c. Role inferred from path, no authorization implied. Entry lists literal navigation references or direct URLs. Each test is pending UI verification. Marker matches require manual review.

|Path|Role|Entry|Behavior and evidence|Backend dependency|Severity|Fix / disposition|Test|
|---|---|---|---|---|---|---|---|
(auth)/_layout.tsx|guest|scripts/reset-project.js|UI / untested|no direct query|high|merged into /login, /signup, /forgot-password|open, deny, reload
(auth)/forgot-password.tsx|guest|app/login.tsx, components/auth/EnhancedLoginForm.tsx|setTimeout L47, onPress L56, onPress L87, onPress L130|no direct query|high|merged into /login, /signup, /forgot-password|open, deny, reload
(auth)/signin.tsx|guest|app/(auth)/signup.tsx, app/classes/[id].tsx|useAuth L3, useAuth L22, Redirect L37, onPress L83|@/context/AuthContext|high|merged into /login, /signup, /forgot-password|open, deny, reload
(auth)/signup.tsx|guest|app/(auth)/signin.tsx, app/role-selection.tsx|useAuth L3, useAuth L25, onPress L80, onPress L161|@/context/AuthContext|high|merged into /login, /signup, /forgot-password|open, deny, reload
(creator)/_layout.tsx|teacher|scripts/reset-project.js|useAuth L7, useAuth L12, Redirect L14|@/context/AuthContext|review|merged into /instructor/dashboard|open, deny, reload
(creator)/activity.tsx|teacher|app/(creator)/index.tsx|mock L37, setTimeout L105, mock L106, onPress L196|no direct query|review|merged into /instructor/dashboard|open, deny, reload
(creator)/analytics.tsx|teacher|app/(creator)/index.tsx, app/admin/dashboard.tsx|useAuth L14, useAuth L157, onPress L267|@/context/AuthContext|review|merged into /instructor/dashboard|open, deny, reload
(creator)/classes.tsx|teacher|app/(creator)/index.tsx, services/messagingService.ts|useAuth L17, onPress L99, onPress L109, onPress L119|@/context/AuthContext|review|merged into /instructor/dashboard|open, deny, reload
(creator)/content.tsx|teacher|app/(creator)/activity.tsx, app/(creator)/index.tsx|useAuth L17, onPress L111, onPress L188, onPress L195|@/context/AuthContext|review|merged into /instructor/dashboard|open, deny, reload
(creator)/courses.tsx|teacher|app/(creator)/activity.tsx, app/(creator)/index.tsx|useAuth L17, onPress L81, onPress L148, onPress L157|@/context/AuthContext|high|merged into /instructor/dashboard|open, deny, reload
(creator)/index.tsx|teacher|direct|useAuth L17, onPress L88, onPress L91, onPress L98|@/context/AuthContext|review|merged into /instructor/dashboard|open, deny, reload
(student)/_layout.tsx|learner|scripts/reset-project.js|UI / untested|no direct query|review|merged into /home|open, deny, reload
(student)/category/[slug].tsx|learner|app/(student)/explore.tsx|onPress L54, onPress L77, onPress L126|no direct query|review|merged into /home|open, deny, reload
(student)/dashboard.tsx|learner|app/instructor/courses/create-step5.tsx|const CONTINUE_LEARNING = [ L51, const RECOMMENDED_COURSES = [ L76, const LIVE_SESSIONS = [ L112, const FEATURED_INSTRUCTORS = [ L135|no direct query|review|merged into /home|open, deny, reload
(student)/explore.tsx|learner|app/(student)/dashboard.tsx, app/(student)/index.tsx|const CATEGORIES = [ L30, const ALL_COURSES = [ L46, onPress L137, onPress L174|no direct query|review|merged into /explore|open, deny, reload
(student)/index.tsx|learner|direct|useAuth L6, useAuth L22, onPress L92, onPress L100|@/src/services/categories|review|merged into /home|open, deny, reload
(student)/messages.tsx|learner|app/(creator)/activity.tsx, app/help/index.tsx|useAuth L4, useAuth L12|no direct query|review|merged into /inbox|open, deny, reload
(student)/my-courses.tsx|learner|app/(student)/dashboard.tsx, app/(student)/index.tsx|useAuth L5, useAuth L13, onPress L72|no direct query|high|merged into /home|open, deny, reload
(student)/profile.tsx|learner|app/(creator)/index.tsx, app/(student)/index.tsx|useAuth L4, useAuth L12, onPress L23, onPress L68|no direct query|review|merged into /account|open, deny, reload
(tabs)/_layout.tsx|learner|scripts/reset-project.js|useAuth L9, useAuth L14|@/context/AuthContext|review|kept or integrated, UI untested|open, deny, reload
(tabs)/community.tsx|learner|app/support.tsx|useAuth L17, onPress L75, onPress L134, onPress L218|@/context/AuthContext|review|merged into /home|open, deny, reload
(tabs)/creator.tsx|teacher|components/auth/EnhancedLoginForm.tsx|useAuth L3, useAuth L27, .from( L51, onPress L90|@/context/AuthContext, @/lib/supabase, learning_content|review|merged into /instructor/dashboard|open, deny, reload
(tabs)/explore.tsx|learner|app/(student)/dashboard.tsx, app/(student)/index.tsx|const ALL_COURSES = [ L22, const CATEGORIES = [ L91, const LEVELS = [ L92, onPress L112|no direct query|review|kept or integrated, UI untested|open, deny, reload
(tabs)/index.tsx|learner|direct|const POPULAR_COURSES = [ L20, const CATEGORIES = [ L63, onPress L80, onPress L109|no direct query|review|merged into /home|open, deny, reload
(tabs)/index_adaptive.tsx|learner|direct|useAuth L19, useAuth L27, .from( L83, .from( L96|@/context/AuthContext, @/lib/supabase, learning_content, users, skills|review|merged into /home|open, deny, reload
(tabs)/learning.tsx|learner|components/dashboard/StudentDashboard.tsx|useAuth L17, onPress L44, onPress L132, onPress L135|@/context/AuthContext|review|kept or integrated, UI untested|open, deny, reload
(tabs)/profile.tsx|learner|app/(creator)/index.tsx, app/(student)/index.tsx|useAuth L1, useAuth L18, onPress L45, onPress L105|@/context/AuthContext|review|merged into /account|open, deny, reload
+not-found.tsx|learner|direct|UI / untested|no direct query|review|kept or integrated, UI untested|open, deny, reload
_layout.tsx|learner|scripts/reset-project.js|useAuth L11, useAuth L17|@/context/AuthContext|review|kept or integrated, UI untested|open, deny, reload
achievements/index.tsx|learner|direct|const ACHIEVEMENTS = [ L13, onPress L36|no direct query|review|replaced, XP history, streak and links, UI unverified|open, deny, reload
admin/dashboard.tsx|admin|direct|const PLATFORM_STATS = [ L14, const ADMIN_TOOLS = [ L21, const RECENT_ACTIVITIES = [ L30, const PENDING_REVIEWS = [ L60|no direct query|high|kept or integrated, UI untested|open, deny, reload
admin/moderation.tsx|admin|app/admin/dashboard.tsx, app/admin/settings.tsx|const MODERATION_TABS = [ L14, const CONTENT_ITEMS = [ L16, onPress L110, onPress L157|no direct query|high|integrated, UI untested|open, deny, reload
admin/settings.tsx|admin|app/admin/dashboard.tsx|const SYSTEM_SETTINGS = [ L14, const PLATFORM_STATS = [ L23, const ADMIN_ACTIONS = [ L30, onPress L53|no direct query|high|replaced, audited publishing switch, UI unverified|open, deny, reload
admin/system-logs.tsx|admin|direct|const LOG_LEVELS = [ L14, const LOGS = [ L16, onPress L132, onPress L193|no direct query|high|integrated, UI untested|open, deny, reload
admin/users/index.tsx|admin|app/admin/dashboard.tsx, app/admin/settings.tsx|const USER_TABS = [ L14, const USERS = [ L16, onPress L51, onPress L81|no direct query|high|integrated, UI untested|open, deny, reload
ai-tutor/index.tsx|learner|direct|const QUICK_ACTIONS = [ L44, setTimeout L68, onPress L86, onPress L187|no direct query|review|replaced, enrolled lesson search only, AI blocked, UI unverified|open, deny, reload
bookmarks/index.tsx|learner|direct|const BOOKMARK_TABS = [ L14, const BOOKMARKS = [ L16, onPress L80, onPress L96|no direct query|review|integrated, UI untested|open, deny, reload
certificates/index.tsx|learner|direct|const CERTIFICATES = [ L13, onPress L52|no direct query|review|kept or integrated, UI untested|open, deny, reload
classes/[id].tsx|learner|direct|useAuth L3, useAuth L48, .from( L63, onPress L89|@/context/AuthContext, @/lib/supabase, classes|review|redirect with session filter|open, deny, reload
classes/index.tsx|learner|app/(creator)/index.tsx, services/messagingService.ts|useAuth L3, useAuth L47, .from( L61, onPress L94|@/context/AuthContext, @/lib/supabase, classes|review|kept or integrated, UI untested|open, deny, reload
community/index.tsx|learner|app/support.tsx|const SUGGESTED_USERS = [ L14, const ACTIVITY_FEED = [ L44, onPress L95, onPress L101|no direct query|review|redirect /inbox|open, deny, reload
config-setup.tsx|learner|direct|.from( L91, onPress L105, onPress L129, onPress L239|@/lib/supabase, user_profiles|review|redirect /home|open, deny, reload
courses/[id]/_layout.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|UI / untested|no direct query|high|kept or integrated, UI untested|open, deny, reload
courses/[id]/about.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|const REQUIREMENTS = [ L20, const WHAT_YOU_LEARN = [ L27|no direct query|high|merged into course detail|open, deny, reload
courses/[id]/detail-new.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|onPress L65, onPress L111, onPress L156, onPress L180|no direct query|high|merged into course detail|open, deny, reload
courses/[id]/enroll.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|onPress L28, onPress L73, onPress L86, onPress L99|no direct query|high|merged into course detail|open, deny, reload
courses/[id]/faq.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|const FAQS = [ L11, onPress L69|no direct query|high|merged into course detail|open, deny, reload
courses/[id]/index.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|useAuth L3, useAuth L118, onPress L151, onPress L222|no direct query|high|kept or integrated, UI untested|open, deny, reload
courses/[id]/reviews.tsx|learner|app/(creator)/activity.tsx, app/(student)/category/[slug].tsx|const REVIEWS = [ L14, const RATING_BREAKDOWN = [ L44, onPress L67, onPress L117|no direct query|high|merged into course detail|open, deny, reload
courses/_layout.tsx|learner|direct|UI / untested|no direct query|high|kept or integrated, UI untested|open, deny, reload
courses/create.tsx|learner|app/instructor/courses/create-step2.tsx, app/instructor/courses/create-step3.tsx|useAuth L2, useAuth L19, .from( L63, onPress L84|@/context/AuthContext, @/lib/supabase, courses|high|redirect /instructor/dashboard|open, deny, reload
courses/index.tsx|learner|app/(creator)/activity.tsx, app/(creator)/index.tsx|useAuth L3, useAuth L45, .from( L59, onPress L95|@/context/AuthContext, @/lib/supabase, courses|high|redirect /explore|open, deny, reload
creator-studio/index.tsx|teacher|direct|const STUDIO_STATS = [ L13, const QUICK_ACTIONS = [ L20, const RECENT_UPLOADS = [ L27, onPress L57|no direct query|review|redirect /instructor/dashboard|open, deny, reload
creator/edit-content/[id].tsx|teacher|app/(tabs)/creator.tsx|useAuth L3, useAuth L27, .from( L54, .from( L90|@/context/AuthContext, @/lib/supabase, learning_content, skills, content|review|redirect /instructor/dashboard|open, deny, reload
creator/upload-documentation.tsx|teacher|app/(tabs)/creator.tsx|useAuth L3, useAuth L26, .from( L47, .from( L127|@/context/AuthContext, @/lib/supabase, skills, content, learning_content|review|redirect /instructor/dashboard|open, deny, reload
creator/upload-project.tsx|teacher|app/(tabs)/creator.tsx|useAuth L3, useAuth L26, .from( L47, .from( L127|@/context/AuthContext, @/lib/supabase, skills, content, learning_content|review|redirect /instructor/dashboard|open, deny, reload
creator/upload-video.tsx|teacher|app/(tabs)/creator.tsx|useAuth L3, useAuth L26, .from( L47, .from( L127|@/context/AuthContext, @/lib/supabase, skills, content, learning_content|review|redirect /instructor/dashboard|open, deny, reload
creators/index.tsx|session|Explore|useAuth L3, useAuth L61, .from( L81, .from( L102|@/context/AuthContext, @/lib/supabase, users, learning_content|review|published instructors with visible profiles|open, deny, reload
downloads/index.tsx|learner|direct|const DOWNLOADED_CONTENT = [ L12, onPress L60|no direct query|review|replaced, mobile video cache with 24-hour expiry, UI unverified|open, deny, reload
feedback.tsx|learner|app/support.tsx|setTimeout L110, onPress L118, onPress L149, onPress L183|no direct query|review|redirect /support|open, deny, reload
forgot-password.tsx|guest|app/login.tsx, components/auth/EnhancedLoginForm.tsx|setTimeout L33, onPress L76, onPress L79, onPress L93|no direct query|high|kept or integrated, UI untested|open, deny, reload
forums/index.tsx|learner|direct|const FORUM_CATEGORIES = [ L13, const RECENT_THREADS = [ L20, onPress L66|no direct query|review|integrated, UI untested|open, deny, reload
gamification/badges.tsx|learner|direct|const BADGE_TABS = [ L14, const BADGES = [ L16, onPress L132, onPress L199|no direct query|review|replaced, completion badges, UI unverified|open, deny, reload
gamification/challenges.tsx|learner|direct|const CHALLENGE_TABS = [ L14, const CHALLENGES = [ L16, onPress L111, onPress L170|no direct query|review|replaced, weekly and streak goals, UI unverified|open, deny, reload
groups/index.tsx|learner|direct|const STUDY_GROUPS = [ L14, onPress L80, onPress L93, onPress L101|no direct query|review|replaced, membership and recent posts, UI unverified|open, deny, reload
help/index.tsx|learner|app/(auth)/forgot-password.tsx, app/support.tsx|const FAQ_CATEGORIES = [ L14, const POPULAR_FAQS = [ L21, const SUPPORT_OPTIONS = [ L39, onPress L71|no direct query|review|redirect /support|open, deny, reload
index.tsx|learner|direct|Redirect L7, Redirect L15|no direct query|review|redirect /home|open, deny, reload
instructor/analytics/index.tsx|teacher|direct|const REVENUE_CHART_DATA = [ L23, const TOP_COURSES = [ L32, onPress L51, onPress L67|no direct query|review|integrated, UI untested|open, deny, reload
instructor/course-insights.tsx|teacher|direct|const PERIOD_TABS = [ L16, const ENGAGEMENT_DATA = [ L18, const LESSON_PERFORMANCE = [ L28, const STUDENT_INSIGHTS = [ L35|no direct query|review|replaced, lesson completion breakdown, UI unverified|open, deny, reload
instructor/courses/create-step2.tsx|teacher|direct|onPress L95, onPress L164, onPress L190, onPress L206|no direct query|high|redirect /instructor/dashboard|open, deny, reload
instructor/courses/create-step3.tsx|teacher|app/instructor/courses/create-step2.tsx|onPress L28, onPress L70, onPress L85, onPress L100|no direct query|high|redirect /instructor/dashboard|open, deny, reload
instructor/courses/create-step4.tsx|teacher|app/instructor/courses/create-step3.tsx|onPress L21, onPress L170|no direct query|high|redirect /instructor/dashboard|open, deny, reload
instructor/courses/create-step5.tsx|teacher|app/instructor/courses/create-step4.tsx|setTimeout L21, onPress L59, onPress L73, onPress L90|no direct query|high|redirect /instructor/dashboard|open, deny, reload
instructor/courses/create.tsx|teacher|app/instructor/courses/create-step2.tsx, app/instructor/courses/create-step3.tsx|const CATEGORIES = [ L13, const LEVELS = [ L14, onPress L29, onPress L85|no direct query|high|kept or integrated, UI untested|open, deny, reload
instructor/dashboard.tsx|teacher|app/instructor/courses/create-step5.tsx|const INSTRUCTOR_STATS = [ L13, const RECENT_ENROLLMENTS = [ L20|no direct query|review|kept or integrated, UI untested|open, deny, reload
instructor/qa/index.tsx|teacher|direct|const QA_TABS = [ L14, const QUESTIONS = [ L16, onPress L95, onPress L168|no direct query|review|replaced, course topics and reply links, UI unverified|open, deny, reload
instructor/revenue.tsx|teacher|direct|const PERIOD_TABS = [ L16, const EARNINGS_DATA = [ L18, const TRANSACTIONS = [ L27, onPress L48|no direct query|review|replaced, free enrollments only, payments blocked, UI unverified|open, deny, reload
instructor/students/index.tsx|teacher|direct|const STUDENTS = [ L13, onPress L33, onPress L60|no direct query|review|replaced, pseudonymous roster and progress, UI unverified|open, deny, reload
leaderboard/index.tsx|learner|direct|const LEADERBOARD_DATA = [ L14, onPress L48, onPress L63|no direct query|review|replaced, opt-in rankings, UI unverified|open, deny, reload
learning-paths/index.tsx|learner|direct|const LEARNING_PATHS = [ L13, const PATH_SKILLS = [ L64, onPress L81|no direct query|review|integrated, UI untested|open, deny, reload
learning/code-editor.tsx|learner|direct|const CODE_TEMPLATES = [ L23, setTimeout L39, onPress L57, onPress L61|no direct query|review|integrated, UI untested|open, deny, reload
learning/design-studio.tsx|learner|direct|const TOOLS = [ L14, const COLORS = [ L23, const LAYERS = [ L27, onPress L45|no direct query|review|replaced, poster editor, UI unverified|open, deny, reload
learning/flashcards.tsx|learner|direct|const FLASHCARD_SETS = [ L16, const SAMPLE_CARDS = [ L23, onPress L84, onPress L105|no direct query|review|integrated, UI untested|open, deny, reload
learning/mind-maps.tsx|learner|direct|const MIND_MAPS = [ L14, const CONCEPT_NODES = [ L21, onPress L44, onPress L76|no direct query|review|replaced, branch editor, UI unverified|open, deny, reload
learning/practice-test.tsx|learner|direct|const PRACTICE_TESTS = [ L14, const TEST_QUESTIONS = [ L21, onPress L101, onPress L219|no direct query|review|replaced, private flashcard practice, UI unverified|open, deny, reload
learning/simulations.tsx|learner|direct|const SIMULATION_CATEGORIES = [ L14, const SIMULATIONS = [ L16, const SIMULATION_STEPS = [ L67, onPress L107|no direct query|review|replaced, projectile lab, UI unverified|open, deny, reload
learning/study-timer.tsx|learner|direct|const TIMER_MODES = [ L14, const RECENT_SESSIONS = [ L20, onPress L85, onPress L101|no direct query|review|kept timer, removed example history|open, deny, reload
lessons/[id]/_layout.tsx|learner|app/lessons/[id]/quiz.tsx, app/lessons/[id]/quiz/results.tsx|UI / untested|no direct query|high|kept or integrated, UI untested|open, deny, reload
lessons/[id]/notes.tsx|learner|app/lessons/[id]/quiz.tsx, app/lessons/[id]/quiz/results.tsx|const MOCK_NOTES = [ L14, onPress L46, onPress L50, onPress L81|no direct query|high|merged into lesson|open, deny, reload
lessons/[id]/quiz.tsx|learner|app/lessons/[id]/quiz/results.tsx, app/lessons/[id]/video.tsx|onPress L105, onPress L112, onPress L152, onPress L171|no direct query|high|merged into lesson|open, deny, reload
lessons/[id]/quiz/_layout.tsx|learner|app/lessons/[id]/quiz.tsx, app/lessons/[id]/quiz/results.tsx|UI / untested|no direct query|high|kept or integrated, UI untested|open, deny, reload
lessons/[id]/quiz/results.tsx|learner|app/lessons/[id]/quiz.tsx, app/lessons/[id]/video.tsx|onPress L49|no direct query|high|merged into lesson|open, deny, reload
lessons/[id]/resources.tsx|learner|app/lessons/[id]/quiz.tsx, app/lessons/[id]/quiz/results.tsx|sample L3, const MOCK_RESOURCES = [ L12, const HELPFUL_LINKS = [ L50, onPress L68|no direct query|high|merged into lesson|open, deny, reload
lessons/[id]/video.tsx|learner|app/lessons/[id]/quiz.tsx, app/lessons/[id]/quiz/results.tsx|onPress L41, onPress L56, onPress L80, onPress L131|no direct query|high|kept or integrated, UI untested|open, deny, reload
lessons/_layout.tsx|learner|direct|UI / untested|no direct query|high|kept or integrated, UI untested|open, deny, reload
live-sessions/index.tsx|learner|app/(student)/dashboard.tsx, src/index.ts|const LIVE_SESSIONS = [ L14, onPress L66, onPress L81|no direct query|review|redirect /classes|open, deny, reload
login.tsx|guest|app/(student)/profile.tsx, app/forgot-password.tsx|useAuth L3, useAuth L24, setTimeout L57, onPress L110|no direct query|high|kept or integrated, UI untested|open, deny, reload
marketplace/index.tsx|learner|direct|const MARKETPLACE_CATEGORIES = [ L14, const MARKETPLACE_ITEMS = [ L21, onPress L77, onPress L110|no direct query|review|replaced, free catalog, UI unverified|open, deny, reload
messages/index.tsx|learner|app/(creator)/activity.tsx, app/(student)/messages.tsx|const CONVERSATIONS = [ L12, onPress L70|no direct query|review|redirect /inbox|open, deny, reload
modal.tsx|learner|direct|UI / untested|no direct query|review|redirect /home|open, deny, reload
notifications/_layout.tsx|learner|direct|UI / untested|no direct query|review|kept or integrated, UI untested|open, deny, reload
notifications/index.tsx|learner|app/(student)/dashboard.tsx, app/(tabs)/community.tsx|const NOTIFICATIONS = [ L14, const NOTIFICATION_TYPES = [ L67, onPress L92, onPress L117|no direct query|review|kept or integrated, UI untested|open, deny, reload
notifications/reminders.tsx|learner|direct|const REMINDERS = [ L14, const WEEK_DAYS = [ L57, onPress L77|no direct query|review|replaced, inbox collection and opt-in local alerts, UI unverified|open, deny, reload
payment/index.tsx|learner|app/admin/dashboard.tsx, app/courses/[id]/enroll.tsx|const PAYMENT_METHODS = [ L14, const TRANSACTIONS = [ L20, onPress L47, onPress L58|no direct query|review|replaced, free enrollment only, payments blocked, UI unverified|open, deny, reload
profile-setup.tsx|learner|app/verify-email.tsx|const SKILLS = [ L20, const GOALS = [ L28, const EXPERIENCE_LEVELS = [ L37, const TIME_COMMITMENTS = [ L43|no direct query|review|redirect /account|open, deny, reload
profile/[id].tsx|learner|app/(student)/profile.tsx, app/(tabs)/profile.tsx|useAuth L3, useAuth L25, .from( L39, .from( L59|@/context/AuthContext, @/lib/supabase, users, user_follows|review|integrated, UI untested|open, deny, reload
profile/_layout.tsx|learner|direct|UI / untested|no direct query|review|kept or integrated, UI untested|open, deny, reload
profile/edit.tsx|learner|app/(student)/profile.tsx, app/(tabs)/profile.tsx|useAuth L4, useAuth L35, setTimeout L74, onPress L112|no direct query|review|redirect /account|open, deny, reload
profile/index.tsx|learner|app/(creator)/index.tsx, app/(student)/index.tsx|useAuth L3, useAuth L40, onPress L71, onPress L89|no direct query|review|redirect /account|open, deny, reload
progress/index.tsx|learner|direct|const COURSE_PROGRESS = [ L23, const WEEKLY_ACTIVITY = [ L29, onPress L49|no direct query|review|integrated, UI untested|open, deny, reload
referral/index.tsx|learner|direct|const REWARDS = [ L21, const REFERRAL_HISTORY = [ L27, onPress L52, onPress L80|no direct query|review|replaced, invitation creation and redemption, UI unverified|open, deny, reload
reset-password.tsx|guest|app/(auth)/forgot-password.tsx, services/authService.ts|setTimeout L41, onPress L49, onPress L66, onPress L105|no direct query|high|kept or integrated, UI untested|open, deny, reload
role-selection.tsx|learner|app/login.tsx, app/welcome.tsx|const ROLES = [ L22, onPress L80, onPress L109, onPress L134|no direct query|review|role guidance and signup intent|open, deny, reload
search/index.tsx|learner|app/(student)/explore.tsx, app/search/results.tsx|const RECENT_SEARCHES = [ L13, const TRENDING_SEARCHES = [ L14, const POPULAR_INSTRUCTORS = [ L15, onPress L37|no direct query|review|redirect /explore|open, deny, reload
search/results.tsx|learner|app/search/index.tsx|onPress L40, onPress L43, onPress L54, onPress L67|no direct query|review|redirect /explore|open, deny, reload
settings/_layout.tsx|learner|direct|UI / untested|no direct query|review|kept or integrated, UI untested|open, deny, reload
settings/about.tsx|learner|direct|const FEATURES = [ L13, const TEAM_LINKS = [ L20, onPress L36|no direct query|review|integrated, UI untested|open, deny, reload
settings/index.tsx|learner|app/(student)/dashboard.tsx, app/(tabs)/profile.tsx|useAuth L2, onPress L24, onPress L34, onPress L43|no direct query|review|redirect /account|open, deny, reload
settings/notifications.tsx|learner|components/settings/EnhancedSettingsScreen.tsx|onPress L27|no direct query|review|replaced, course and message preferences, UI unverified|open, deny, reload
settings/privacy.tsx|learner|components/settings/EnhancedSettingsScreen.tsx|onPress L26|no direct query|review|replaced, visibility, ranking, sessions and deletion request, UI unverified|open, deny, reload
signup.tsx|guest|app/(auth)/signin.tsx, app/role-selection.tsx|useAuth L4, useAuth L26, setTimeout L87, onPress L108|no direct query|high|kept or integrated, UI untested|open, deny, reload
skills/_layout.tsx|learner|direct|UI / untested|no direct query|review|kept or integrated, UI untested|open, deny, reload
skills/index.tsx|learner|direct|.from( L79, .from( L117, .from( L124, .from( L133|@/lib/supabase, skills, learning_content|review|redirect /explore|open, deny, reload
splash.tsx|learner|direct|setTimeout L48, setTimeout L60, setTimeout L63|no direct query|review|redirect /home|open, deny, reload
support.tsx|learner|app/(tabs)/profile.tsx, components/settings/EnhancedSettingsScreen.tsx|onPress L83, onPress L183, onPress L194, onPress L226|no direct query|review|kept or integrated, UI untested|open, deny, reload
verify-email.tsx|guest|app/signup.tsx|setTimeout L44, mock L46, onPress L51, setTimeout L66|no direct query|high|kept or integrated, UI untested|open, deny, reload
welcome.tsx|guest|app/(tabs)/profile.tsx, app/index.tsx|useAuth L2, useAuth L9|@/context/AuthContext|high|kept or integrated, UI untested|open, deny, reload
wishlist/index.tsx|learner|direct|const WISHLIST_COURSES = [ L13, onPress L58|no direct query|review|kept or integrated, UI untested|open, deny, reload
(tabs)/account.tsx|session|direct or tab|new route|Supabase|high|kept or integrated, UI untested|UI pending
(tabs)/home.tsx|session|direct or tab|new route|Supabase|high|kept or integrated, UI untested|UI pending
(tabs)/inbox.tsx|session|direct or tab|new route|Supabase|high|kept or integrated, UI untested|UI pending
auth/callback.tsx|session|direct or tab|new route|Supabase|high|kept or integrated, UI untested|UI pending
messages/[threadId].tsx|session|direct or tab|new route|Supabase|high|kept or integrated, UI untested|UI pending
signin.tsx|guest|direct|alias|Auth|high|/login|pending
verify/[id].tsx|public|certificate link|issue date and course or revocation|verify_certificate|high|new|unknown ID returned null via hosted API, UI pending
settings/appearance.tsx|session|account preferences|device display controls|AsyncStorage|low|new|preference parser and palette unit tests, device QA pending
