# Data API

Use the [configured client](lib/client.ts) with the public project URL and publishable key. It forwards the current Auth session. Use the generated [function signatures](types/skillbox.ts) for argument names and return values. Never put privileged credentials in the client.

| RPC | Access and result |
|---|---|
| `browse_courses(term, page_number)` | Guests or members. JSON text with up to 12 published summaries and one lookahead. Page numbering starts at zero. |
| `service_status()` | Guests or members. JSON text with maintenance and minimum client version. |
| `verify_certificate(credential)` | Public status for a known UUID. Unknown IDs return null. |
| `person(person_id)` | A member can look up a profile shared by its owner. |
| `syllabus(cid)` | Signed-in preview of module, title, kind and order. No private body or answer. |
| `enroll(cid)`, `checkpoint` | Sign-in and course access checks. Reread the current revision before retrying a conflict. |
| `assessment`, `submit_work`, `grade` | Learner attempts and submissions, instructor grading. Use the client operation and revision fields. |
| `group_directory(gid)` | Group members only. Uses aliases for hidden members. |
| `my_sessions()` | Own device timestamps, without session IDs. |
| `pause_account()`, `can_resume()`, `resume_account()` | Caller only. Fresh authentication and applicable second factor required to resume. |
| `next_delivery`, `delivery_result` | Restricted worker operations. No mobile access. |

For a browser or native client, call `await read(db.rpc("browse_courses", { term: "math", page_number: 0 }))` and parse the returned JSON text. Show an empty state on an empty array. A failed query needs an explicit retry. Discard responses from a previous account or prior search. Do not log bearer tokens, signed media URLs or student answers.

[Anonymous checks](scripts/verify-anonymous.mjs) use the public key. The [multi-account test](tests/web-learning.cjs) exercises local SQL through a limited test transport. It does not validate the hosted Auth, Realtime or REST service.
