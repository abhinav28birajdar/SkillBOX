# SkillBOX database

The ordered SQL files in [supabase/migrations](supabase/migrations) define the supported installation. The generated [TypeScript contract](types/skillbox.ts) describes rows and functions. Types alone cannot express column grants, ownership, membership or which transitions are permitted.

| Domain | Storage and boundary |
|---|---|
| Identity | An Auth trigger creates a student profile. Role, suspension and pause are controlled on the server. Profile lookup returns a restricted projection for visible people. |
| Discovery | Published summaries use a guest RPC. Training venues require instructor opt-in and signed-in readers. History belongs to the learner. |
| Course | Each course belongs to its instructor. Lessons have ordered positions. An enrollment is unique per student and course. |
| Learning | Progress has a revision. The student owns notes and bookmarks. Quiz keys stay in the private schema. Grades and completion depend on server actions. |
| Community | Membership controls course discussions, announcements, group replies and the member directory. Thread membership controls messages. |
| Realtime | `activity_updates` has a random key, optional owner and revision. Catalogue changes use a shared row for active users. Enrollment, progress and assignment changes target the learner and coach separately. Clients can only read allowed rows and must reload the actual data through normal access controls. |
| Operations | Support tickets have authors and status. Delivery jobs and device records stay private. Availability exposes only maintenance and minimum version. |

Public RPCs use invoker privileges. Sensitive work runs in routines under `skillbox_rpc` and `skillbox_private`, outside the exposed schema list. Keep RLS and column grants in sync. Test a clean migration with `npm test` and regenerate the contract with `npm run types:db`. See [deployment](DEPLOYMENT.md) before changing an existing project.
