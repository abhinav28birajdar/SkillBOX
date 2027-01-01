import { PGlite } from "@electric-sql/pglite";
import { migrateFixture } from "./fixture.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test("SkillBOX database boundary", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrateFixture(db);
  if (process.env.GENERATE_TYPES)
    await (await import("../scripts/types.mjs")).generate(db);
  const [admin, teacher, student, other] = Array.from({ length: 4 }, () =>
    randomUUID(),
  );
  const sql = async (q, ...p) => (await db.query(q, p)).rows;
  const one = async (...args) => (await sql(...args))[0];
  assert.deepEqual(
    await sql(
      "select proname from pg_proc where pronamespace='public'::regnamespace and prosecdef",
    ),
    [],
  );
  assert.deepEqual(
    await sql(
      "select proname from pg_proc where pronamespace='skillbox_rpc'::regnamespace and has_function_privilege('anon',oid,'execute') order by proname",
    ),
    ["browse_courses", "service_status", "verify_certificate"].map(
      (proname) => ({ proname }),
    ),
  );
  const login = (id) =>
    db.exec(
      "reset role;set role authenticated;set request.jwt.claim.sub='" +
        id +
        "'",
    );
  for (const id of [admin, teacher, student, other])
    await sql('insert into auth.users values($1,\'{"role":"admin"}\')', id);
  await sql("update profiles set role='admin' where id=$1", admin);
  await sql("insert into auth.mfa_factors values($1,'verified')", student);
  const checkSession = randomUUID();
  await sql(
    "insert into auth.sessions(id,user_id) values($1,$2)",
    checkSession,
    student,
  );
  await login(student);
  assert.deepEqual(await sql("select * from profiles"), []);
  assert.equal((await one("select my_sessions() devices")).devices, "[]");
  await sql(
    "select set_config('request.jwt.claims',$1,false)",
    JSON.stringify({ aal: "aal2", session_id: checkSession }),
  );
  assert.deepEqual(await sql("select id from profiles"), [{ id: student }]);
  const devices = JSON.parse(
    (await one("select my_sessions() devices")).devices,
  );
  assert.equal(devices.length, 1);
  assert.equal(devices[0].current, true);
  assert.ok(!JSON.stringify(devices).includes(checkSession));
  await login(other);
  assert.equal((await one("select my_sessions() devices")).devices, "[]");
  await db.exec(
    "reset role;delete from auth.mfa_factors;delete from auth.sessions;set request.jwt.claims='{}'",
  );
  await login(teacher);
  const venue =
    "insert into venues(name,locality,lat_e4,lon_e4,listed) values('Studio A','Pune',185204,738567,false)";
  await assert.rejects(sql(venue), /row-level/);
  assert.deepEqual(await sql("select role from profiles"), [
    { role: "student" },
  ]);
  await assert.rejects(
    sql("update profiles set role='admin'"),
    /permission denied/,
  );
  await sql(
    "insert into applications(statement) values('Teaching mathematics')",
  );
  await assert.rejects(
    sql("insert into courses(title) values('Algebra')"),
    /row-level/,
  );
  await assert.rejects(
    sql("select moderate($1,'approved','myself')", teacher),
    /Administrator/,
  );
  await login(admin);
  await sql("select moderate($1,'approved','Verified credentials')", teacher);
  await login(teacher);
  await sql(venue);
  assert.deepEqual(await sql("select * from activity_updates"), []);
  await db.exec("reset role;set role anon");
  await assert.rejects(
    sql("select * from activity_updates"),
    /permission denied/,
  );
  await login(teacher);
  await assert.rejects(sql("select pause_account()"), /learner/);
  await assert.rejects(
    sql("update venues set lat_e4=910000"),
    /check constraint/,
  );
  await login(student);
  assert.deepEqual(await sql("select * from venues"), []);
  await assert.rejects(
    sql("insert into connections(member) values($1)", teacher),
    /row-level/,
  );
  await login(teacher);
  await sql("update venues set listed=true");
  assert.deepEqual(await sql("select owner from activity_updates"), [
    { owner: null },
  ]);
  await assert.rejects(
    sql("insert into activity_updates(owner) values (auth.uid())"),
    /permission denied/,
  );
  await assert.rejects(
    sql("update activity_updates set revision=gen_random_uuid()"),
    /permission denied/,
  );
  await sql("update profiles set visible=true where id=auth.uid()");
  await login(student);
  assert.deepEqual(await sql("select name from venues"), [
    { name: "Studio A" },
  ]);
  assert.deepEqual(await sql("delete from venues returning owner"), []);
  await sql("insert into connections(member) values($1)", teacher);
  await sql(
    "insert into preferences(owner,daily_minutes,preferred_language) values(auth.uid(),30,'English')",
  );
  await assert.rejects(
    sql("update preferences set daily_minutes=0"),
    /check constraint/,
  );
  await assert.rejects(
    sql("delete from preferences where owner=auth.uid()"),
    /permission denied/,
  );
  await login(other);
  assert.deepEqual(await sql("select * from connections"), []);
  await login(teacher);
  await sql("delete from connections where member=auth.uid()");
  await sql("update profiles set visible=false where id=auth.uid()");
  await sql("delete from venues");
  assert.deepEqual(await sql("select role from profiles where id=auth.uid()"), [
    { role: "teacher" },
  ]);
  assert.deepEqual(
    await sql("select status from applications where student=auth.uid()"),
    [{ status: "approved" }],
  );
  const { id: cid } = await one(
    "insert into courses(title) values('Algebra') returning id",
  );
  await login(student);
  assert.equal((await sql("select * from courses")).length, 0);
  await assert.rejects(sql("select enroll($1)", cid), /unavailable/);
  assert.equal((await one("select syllabus($1) s", cid)).s, "[]");
  await assert.rejects(
    sql("insert into recent_courses(course) values($1)", cid),
    /row-level/,
  );
  await login(teacher);
  assert.deepEqual(
    await sql(
      "select title,step,status from courses where teacher=auth.uid() and id=$1",
      cid,
    ),
    [{ title: "Algebra", step: 1, status: "draft" }],
  );
  await assert.rejects(sql("select publish_course($1)", cid), /curriculum/);
  await sql(
    "update courses set description='Learn linear algebra' where id=$1",
    cid,
  );
  const add = async (kind) =>
    (
      await one(
        "select add_lesson($1,'Basics',$2,'Read this',$2,array['a','b'],2) as id",
        cid,
        kind,
      )
    ).id;
  const article = await add("article"),
    quiz = await add("quiz"),
    task = await add("assignment");
  await sql(
    "insert into storage.objects values('lessons',$1)",
    cid + "/private.mp4",
  );
  await db.exec("reset role;set role anon");
  const browse = async (term) =>
    JSON.parse((await one("select browse_courses($1,0) result", term)).result);
  assert.deepEqual(await browse(""), []);
  assert.deepEqual(JSON.parse((await one("select service_status() s")).s), {
    maintenance: false,
    minimum: "0.0.0",
  });
  await assert.rejects(sql("select pause_account()"), /permission/);
  await assert.rejects(sql("select can_resume()"), /permission/);
  await assert.rejects(sql("select resume_account()"), /permission/);
  await assert.rejects(sql("select * from courses"), /permission/);
  await login(teacher);
  await sql("select publish_course($1)", cid);
  await db.exec("reset role;set role anon");
  const previews = await browse("alGeb");
  assert.equal(previews.length, 1);
  assert.equal(previews[0].id, cid);
  assert.deepEqual(Object.keys(previews[0]).sort(), [
    "category",
    "difficulty",
    "id",
    "language",
    "summary",
    "title",
  ]);
  assert.deepEqual(await browse("%"), []);
  await login(other);
  assert.equal((await sql("select * from lessons")).length, 0);
  assert.equal((await sql("select * from storage.objects")).length, 0);
  await assert.rejects(sql("select publish_course($1)", cid), /curriculum/);
  await login(student);
  assert.deepEqual(
    await sql("select id from courses where status='published'"),
    [{ id: cid }],
  );
  assert.deepEqual(
    await sql("select id from lessons where course=$1", cid),
    [],
  );
  const preview = JSON.parse((await one("select syllabus($1) s", cid)).s);
  assert.equal(preview.length, 3);
  assert.deepEqual(Object.keys(preview[0]).sort(), [
    "kind",
    "module",
    "position",
    "title",
  ]);
  for (let n = 0; n < 2; n++) await sql("select enroll($1)", cid);
  for (let n = 0; n < 2; n++)
    await sql(
      "insert into recent_courses(student,course,viewed) values(auth.uid(),$1,now()) on conflict(student,course) do update set viewed=excluded.viewed",
      cid,
    );
  assert.deepEqual(await sql("select course from recent_courses"), [
    { course: cid },
  ]);
  await login(other);
  assert.deepEqual(await sql("select * from recent_courses"), []);
  await login(student);
  const signal =
    "select revision from activity_updates where owner is not null";
  const enrolledSignal = (await one(signal)).revision;
  assert.deepEqual(
    await sql("select owner from activity_updates where owner is not null"),
    [{ owner: student }],
  );
  await login(teacher);
  assert.deepEqual(
    await sql("select owner from activity_updates where owner is not null"),
    [{ owner: teacher }],
  );
  const rosterSignal = (await one(signal)).revision;
  await login(other);
  assert.deepEqual(await sql("select owner from activity_updates"), [
    { owner: null },
  ]);
  await login(student);
  assert.equal((await sql("select * from enrollments")).length, 1);
  assert.deepEqual(
    await sql(
      "select id from courses join enrollments on course=id where student=auth.uid()",
    ),
    [{ id: cid }],
  );
  assert.deepEqual(
    await sql("select id from lessons where course=$1 order by position", cid),
    [{ id: article }, { id: quiz }, { id: task }],
  );
  await login(teacher);
  assert.deepEqual(
    await sql("select student from enrollments where course=$1", cid),
    [{ student }],
  );
  await login(other);
  assert.deepEqual(
    await sql("select student from enrollments where course=$1", cid),
    [],
  );
  await login(student);
  assert.equal((await sql("select * from storage.objects")).length, 0);
  await sql("select checkpoint($1,42,0,true)", article);
  assert.notEqual((await one(signal)).revision, enrolledSignal);
  await login(teacher);
  assert.notEqual((await one(signal)).revision, rosterSignal);
  await login(student);
  await assert.rejects(
    sql("select checkpoint($1,0,0,false)", article),
    /Refresh/,
  );
  assert.equal((await one("select seconds from progress")).seconds, 42);
  await assert.rejects(
    sql("select checkpoint($1,0,0,true)", quiz),
    /unavailable/,
  );
  await assert.rejects(
    sql("select * from skillbox_private.answers"),
    /permission denied/,
  );
  await sql(
    "insert into quiz_drafts(lesson,choice,flagged) values($1,1,true)",
    quiz,
  );
  await login(other);
  assert.deepEqual(await sql("select * from quiz_drafts"), []);
  await login(student);
  for (const n of [1, 2])
    assert.equal(
      (await one("select answer_quiz($1,$2) as ok", quiz, n)).ok,
      n === 2,
    );
  assert.deepEqual(await sql("select * from quiz_drafts"), []);
  const workPath = student + "/" + task + "/" + randomUUID() + ".pdf";
  await sql("insert into storage.objects values('attachments',$1)", workPath);
  await sql("select submit_file($1,'My solution',$2)", task, workPath);
  await login(other);
  assert.deepEqual(
    await sql("select name from storage.objects where bucket_id='attachments'"),
    [],
  );
  await login(teacher);
  assert.deepEqual(
    await sql("select name from storage.objects where bucket_id='attachments'"),
    [{ name: workPath }],
  );
  await sql(
    "update lessons set deadline=now()+interval '1 day' where id=$1",
    task,
  );
  await login(student);
  assert.deepEqual(
    await sql(
      "update lessons set deadline=null where id=$1 returning id",
      task,
    ),
    [],
  );
  const preWork = (await one(signal)).revision;
  await sql("select submit_work($1,'My solution')", task);
  const afterWork = (await one(signal)).revision;
  assert.notEqual(preWork, afterWork);
  assert.equal(
    (await one("select attachment from submissions")).attachment,
    null,
  );
  await assert.rejects(
    sql("select grade($1,$2,99,'good')", task, student),
    /Instructor/,
  );
  assert.equal((await sql("select * from certificates")).length, 0);
  await login(teacher);
  await sql("select grade($1,$2,86,'good')", task, student);
  await login(other);
  assert.deepEqual(await sql(signal), []);
  await login(student);
  assert.notEqual((await one(signal)).revision, afterWork);
  assert.equal((await sql("select * from certificates")).length, 1);
  assert.equal((await sql("select * from notifications")).length, 4);
  assert.equal(
    (await sql("select * from notifications where milestone")).length,
    1,
  );
  assert.equal(
    (
      await one(
        "select assignment from notifications where assignment is not null",
      )
    ).assignment,
    task,
  );
  const { id: credential } = await one("select id from certificates");
  await db.exec("reset role;set role anon");
  assert.match(
    (await one("select verify_certificate($1) status", credential)).status,
    /Issued/,
  );
  await assert.rejects(sql("select * from certificates"), /permission denied/);
  await db.exec("reset role");
  await sql("update certificates set revoked_at=now() where id=$1", credential);
  assert.equal(
    (await one("select verify_certificate($1) status", credential)).status,
    "Revoked",
  );
  await login(student);
  const client = randomUUID();
  for (let i = 0; i < 2; i++)
    await sql("select post_message($1,$2,'Question')", cid, client);
  assert.equal((await sql("select * from posts")).length, 1);
  await sql(
    "insert into study_items(kind,title,body) values('flashcard','Question','Answer')",
  );
  await sql("insert into bookmarks(lesson) values($1)", article);
  const { id: ticket } = await one(
    "insert into tickets(category,body) values('support','Please help') returning id",
  );
  await assert.rejects(
    sql("select handle_ticket($1,'resolved','fixed')", ticket),
    /Administrator/,
  );
  await login(other);
  for (const table of ["posts", "study_items", "bookmarks", "tickets"])
    assert.deepEqual(await sql("select * from " + table), []);
  await assert.rejects(
    sql("select post_message($1,$2,'Blocked')", cid, randomUUID()),
    /membership/,
  );
  await login(admin);
  await sql("select handle_ticket($1,'resolved','fixed')", ticket);
  await login(student);
  assert.equal((await one("select status from tickets")).status, "resolved");

  await login(other);
  await login(student);
  const { tid } = await one("select contact_teacher($1) tid", cid);
  const nonce = randomUUID();
  for (let n = 0; n < 2; n++)
    await sql("select send_message($1,$2,'Hello')", tid, nonce);
  await login(teacher);
  assert.equal((await sql("select * from messages")).length, 1);
  assert.equal(
    Number((await one("select unread from thread_summary()")).unread),
    1,
  );
  await sql("select mark_read($1,1)", tid);
  assert.equal(
    Number((await one("select unread from thread_summary()")).unread),
    0,
  );
  assert.equal(
    Number((await one("select last_read from thread_participants")).last_read),
    1,
  );
  await sql("insert into thread_settings(thread,blocked) values($1,true)", tid);
  await login(student);
  await assert.rejects(
    sql("select send_message($1,$2,'Hello')", tid, randomUUID()),
    /blocked/,
  );
  await login(teacher);
  await sql("update thread_settings set blocked=false,muted=true");
  const before = await sql("select * from notifications");
  await login(student);
  await sql("select send_message($1,$2,'Hello')", tid, randomUUID());
  await login(teacher);
  assert.deepEqual(await sql("select * from notifications"), before);
  const { id: sid } = await one(
    "insert into live_sessions(course,title,scheduled_at,capacity) values($1,'Review',now()+interval '1 day',1) returning id",
    cid,
  );
  await login(student);
  assert.deepEqual(
    await one("select reserve($1)", sid),
    await one("select reserve($1)", sid),
  );
  const scheduled = await one(
    "select due_at from reminders where booking is not null",
  );
  assert.ok(scheduled);
  await login(teacher);
  await sql(
    "update live_sessions set scheduled_at=scheduled_at+interval '1 hour' where id=$1",
    sid,
  );
  await login(student);
  assert.notDeepEqual(
    await one("select due_at from reminders where booking is not null"),
    scheduled,
  );
  assert.deepEqual(
    await sql("update reservations set attended=true returning id"),
    [],
  );
  await login(other);
  await sql("select enroll($1)", cid);
  await assert.rejects(sql("select reserve($1)", sid), /full/);
  await assert.rejects(
    sql("select send_message($1,$2,'No')", tid, randomUUID()),
    /unavailable/,
  );
  assert.deepEqual(await sql("select * from messages"), []);

  assert.equal((await sql("select * from notifications")).length, 1);
  for (const table of ["certificates", "progress", "attempts", "submissions"])
    assert.deepEqual(await sql("select * from " + table), []);
  await login(admin);
  await login(student);
  assert.equal(
    Number((await one("select sum(xp) total from awards")).total),
    60,
  );
  await assert.rejects(sql("update awards set xp=25"), /permission/);
  await sql("update profiles set username='learner'");
  assert.deepEqual(await sql("select * from standings()"), []);
  await sql(
    "insert into preferences(ranked) values(true) on conflict(owner) do update set ranked=true",
  );
  assert.equal((await one("select * from standings()")).handle, "learner");
  const { code } = await one(
    "insert into invitations default values returning code",
  );
  await assert.rejects(sql("select redeem_invite($1)", code), /Invalid/);
  await sql("insert into reminders(title,due_at) values('Study',now())");
  await sql("select collect_reminders()");
  await sql("select collect_reminders()");
  assert.equal(
    (await sql("select * from notifications where body='Study'")).length,
    1,
  );
  const { id: circle } = await one(
    "insert into study_groups(course,title) values($1,'Team') returning id",
    cid,
  );
  await sql(
    "insert into group_posts(circle,body) values($1,'Welcome')",
    circle,
  );
  await login(other);
  for (const table of [
    "invitations",
    "preferences",
    "awards",
    "group_posts",
    "reminders",
  ])
    assert.deepEqual(await sql("select * from " + table), []);
  await assert.rejects(
    sql("insert into group_posts(circle,body) values($1,'Hi')", circle),
    /row-level/,
  );
  const directory = async () =>
    JSON.parse((await one("select group_directory($1) d", circle)).d);
  assert.deepEqual(await directory(), []);
  await sql("insert into group_members(circle) values($1)", circle);
  assert.equal((await sql("select * from group_posts")).length, 1);
  assert.equal((await directory()).length, 2);
  assert.ok(!JSON.stringify(await directory()).includes(student));
  const parent = (
    await one("select id from group_posts where circle=$1", circle)
  ).id;
  const reply = (
    await one(
      "insert into group_posts(circle,parent,body) values ($1,$2,'Reply') returning id",
      circle,
      parent,
    )
  ).id;
  await assert.rejects(
    sql(
      "insert into group_posts(circle,parent,body) values ($1,$2,'Nested')",
      circle,
      reply,
    ),
    /unavailable/,
  );
  await assert.rejects(
    sql(
      "insert into group_posts(circle,parent,body) values ($1,$2,'Outside')",
      randomUUID(),
      parent,
    ),
    /unavailable/,
  );
  const event = randomUUID();
  const post = () =>
    sql(
      "insert into announcements(id,course,body) values ($1,$2,'Check lesson two')",
      event,
      cid,
    );
  await assert.rejects(post(), /row-level/);
  await login(teacher);
  await post();
  await assert.rejects(post(), /duplicate/);
  await login(admin);
  assert.deepEqual(await sql("select * from announcements"), []);
  await login(other);
  assert.deepEqual(await sql("select body from announcements"), [
    { body: "Check lesson two" },
  ]);
  assert.deepEqual(
    await sql("select body from notifications where announcement=$1", event),
    [{ body: "New course announcement" }],
  );
  await sql("select redeem_invite($1)", code);
  await assert.rejects(sql("select redeem_invite($1)", code), /duplicate/);
  await assert.rejects(sql("select set_publishing(false)"), /Administrator/);
  await login(admin);
  await sql("select set_publishing(false)");
  await login(teacher);
  const videoCourse = (
    await one(
      "insert into courses(title,description) values('Motion','Study projectile motion') returning id",
    )
  ).id;
  const path = videoCourse + "/motion.mp4";
  await sql("insert into storage.objects values('lessons',$1)", path);
  const video = (
    await one(
      "select add_lesson($1,'Intro','Flight','Watch','video',null,null,$2) id",
      videoCourse,
      path,
    )
  ).id;
  await assert.rejects(sql("select publish_course($1)", videoCourse), /paused/);
  await login(admin);
  await sql("select set_publishing(true)");
  await login(teacher);
  await sql("select publish_course($1)", videoCourse);
  await sql("select allow_download($1,true)", video);
  await login(student);
  assert.deepEqual(await sql("select * from storage.objects"), []);
  await sql("select enroll($1)", videoCourse);
  assert.deepEqual(await sql("select name from storage.objects"), [
    { name: path },
  ]);
  await assert.rejects(
    sql("select allow_download($1,false)", video),
    /Instructor/,
  );
  await login(admin);
  await login(student);
  await assert.rejects(
    sql("select archive_course($1,true,'Retire')", videoCourse),
    /unavailable/,
  );
  await login(teacher);
  await sql("select archive_course($1,true,'Retire')", videoCourse);
  await login(other);
  await assert.rejects(sql("select enroll($1)", videoCourse), /unavailable/);
  const chatPath = student + "/" + tid + "/" + randomUUID() + ".jpg";
  await assert.rejects(
    sql("insert into storage.objects values('attachments',$1)", chatPath),
    /row-level/,
  );
  await login(student);
  assert.equal(
    (await sql("select id from lessons where id=$1", video)).length,
    1,
  );
  await sql("insert into storage.objects values('attachments',$1)", chatPath);
  const fileNonce = randomUUID();
  for (let n = 0; n < 2; n++)
    await sql("select send_file($1,$2,'Photo',$3)", tid, fileNonce, chatPath);
  await login(teacher);
  assert.equal(
    (await sql("select name from storage.objects where name=$1", chatPath))
      .length,
    1,
  );
  assert.equal(
    (await sql("select id from messages where attachment=$1", chatPath)).length,
    1,
  );
  await login(other);
  assert.deepEqual(
    await sql("select name from storage.objects where name=$1", chatPath),
    [],
  );
  await assert.rejects(
    sql("select send_file($1,$2,'Photo',$3)", tid, randomUUID(), chatPath),
    /Invalid/,
  );
  await login(admin);
  await login(student);
  const evidence = (
    await one("select report_id from messages where attachment=$1", chatPath)
  ).report_id;
  const reportDM = () =>
    one("select report_content('message',$1,'Unwanted message') id", evidence);
  await assert.rejects(reportDM(), /unavailable/);
  await login(other);
  await assert.rejects(reportDM(), /unavailable/);
  await login(teacher);
  const caseId = (await reportDM()).id;
  assert.equal((await reportDM()).id, caseId);
  await login(admin);
  await sql("select review_content($1,'Policy violation')", caseId);
  await login(teacher);
  assert.deepEqual(
    await sql("select name from storage.objects where name=$1", chatPath),
    [],
  );
  assert.equal(
    (await one("select removed from messages where report_id=$1", evidence))
      .removed,
    true,
  );
  await login(student);
  const installation = randomUUID(),
    sessionId = randomUUID();
  await db.exec("reset role");
  await sql("insert into auth.sessions values($1,$2)", sessionId, student);
  await sql(
    "select set_config('request.jwt.claims',$1,false)",
    JSON.stringify({ session_id: sessionId }),
  );
  await login(student);
  const register = () =>
    sql(
      "select register_device($1,'ExponentPushToken[local_test_only]')",
      installation,
    );
  await assert.rejects(register(), /unavailable/);
  await db.exec("reset role;update platform_settings set push_enabled=true");
  await login(other);
  await assert.rejects(register(), /unavailable/);
  await login(student);
  await sql("update preferences set push=true");
  await register();
  await assert.rejects(
    sql("select * from skillbox_private.devices"),
    /permission/,
  );
  await assert.rejects(sql("select next_delivery()"), /permission/);
  await sql("update preferences set quiet_start=0,quiet_end=0");
  const queue = async () => {
    await db.exec("reset role");
    await sql(
      "insert into notifications(recipient,body) values($1,'Private body')",
      student,
    );
    await db.exec("set role service_role");
  };
  const nextJob = async () =>
    JSON.parse((await one("select next_delivery() val")).val);
  await queue();
  const pendingJob = await nextJob();
  assert.ok(pendingJob.lease);
  assert.equal(JSON.stringify(pendingJob).includes("Private body"), false);
  assert.deepEqual(await nextJob(), {});
  const result = (j, outcome) =>
    sql("select delivery_result($1,$2,$3,'ticket-id')", j.id, j.lease, outcome);
  await result(pendingJob, "ticket");
  await assert.rejects(result(pendingJob, "ticket"), /lease/);
  const dueJob = async () => {
    await db.exec(
      "reset role;update skillbox_private.deliveries set due=now()-interval '1 second';set role service_role",
    );
    return nextJob();
  };
  const checkJob = await dueJob();
  assert.equal(checkJob.ticket, "ticket-id");
  await result(checkJob, "delivered");
  await queue();
  const transient = await nextJob();
  await result(transient, "retry");
  assert.deepEqual(await nextJob(), {});
  const secondTry = await dueJob();
  assert.equal(secondTry.id, transient.id);
  assert.notEqual(secondTry.lease, transient.lease);
  await result(secondTry, "unknown");
  await login(student);
  await sql(
    "update preferences set quiet_start=extract(hour from now() at time zone 'UTC')::int,quiet_end=(extract(hour from now() at time zone 'UTC')::int+1)%24",
  );
  await queue();
  assert.deepEqual(await nextJob(), {});
  await login(student);
  await sql("update preferences set quiet_start=0,quiet_end=0");
  await result(await dueJob(), "invalid");
  await db.exec("reset role");
  assert.deepEqual(await sql("select * from skillbox_private.devices"), []);
  await login(student);
  await sql("update preferences set push=true");
  await register();
  await queue();
  await db.exec("reset role;delete from auth.sessions;set role service_role");
  assert.deepEqual(await nextJob(), {});
  await db.exec("reset role;update platform_settings set push_enabled=false");
  await login(student);
  const noteKey = randomUUID();
  const append = () =>
    one("select append_note($1,$2,30,'Private') id", article, noteKey);
  const saved = await append();
  assert.deepEqual(await append(), saved);
  await assert.rejects(
    sql("select append_note($1,$2,31,'Changed')", article, noteKey),
    /conflict/,
  );
  await login(other);
  assert.deepEqual(await sql("select * from notes where id=$1", saved.id), []);
  await assert.rejects(
    sql("select append_note($1,$2,0,'No')", video, randomUUID()),
    /unavailable/,
  );
  await login(student);
  await sql("delete from notes where id=$1", saved.id);
  assert.deepEqual(await append(), saved);
  assert.deepEqual(await sql("select * from notes where id=$1", saved.id), []);
  for (const source of ["group", "forum"]) {
    const post = (
      await one(
        "select id from " +
          (source === "group" ? "group_posts" : "posts") +
          " where author=$1 limit 1",
        student,
      )
    ).id;
    const report = () =>
      one("select report_content($1,$2,'Flagged for review') id", source, post);
    await login(teacher);
    if (source === "group") await assert.rejects(report(), /unavailable/);
    await login(other);
    const ticket = await report();
    assert.deepEqual(await report(), ticket);
    assert.deepEqual(await sql("select * from content_reports"), []);
    const remove = () =>
      sql("select review_content($1,'Policy violation')", ticket.id);
    await assert.rejects(remove(), /Administrator/);
    await login(admin);
    await assert.rejects(
      sql("select review_content($1,' ')", ticket.id),
      /constraint/,
    );
    await remove();
    await assert.rejects(remove(), /unavailable/);
    await login(student);
    assert.equal(
      (
        await one(
          "select body from " +
            (source === "group" ? "group_posts" : "posts") +
            " where id=$1",
          post,
        )
      ).body,
      "Removed by moderation",
    );
    if (source === "forum")
      await assert.rejects(
        sql("select post_message($1,$2,'Reply',$3)", cid, randomUUID(), post),
        /closed/,
      );
  }
  await login(admin);
  await login(teacher);
  const examCourse = (
    await one(
      "insert into courses(title,description) values('Final assessment','Assess skills') returning id",
    )
  ).id;
  const createTest = (key, minutes = 1, choices = ["A", "B"]) =>
    one(
      "select create_assessment($1,'Unit','Test','Complete both',$2,$3,$4) id",
      examCourse,
      minutes,
      JSON.stringify([
        { prompt: "First", choices, answer: 2 },
        { prompt: "Second", choices, answer: 1 },
      ]),
      key,
    );
  const examKey = randomUUID();
  await assert.rejects(
    createTest(randomUUID(), 1, ["A", "a"]),
    /Invalid question/,
  );
  const { id: exam } = await createTest(examKey);
  assert.equal((await createTest(examKey)).id, exam);
  const { id: practice } = await createTest(randomUUID(), 0);
  await sql("select publish_course($1)", examCourse);
  const run = async (
    op,
    id = randomUUID(),
    revision = 0,
    index = 1,
    choice = 0,
    lesson = exam,
  ) =>
    JSON.parse(
      (
        await one(
          "select assessment($1,$2,$3,$4,$5,$6,true) val",
          lesson,
          op,
          id,
          revision,
          index,
          choice,
        )
      ).val,
    );
  await login(other);
  await assert.rejects(run("start"), /Enrollment/);
  await login(student);
  await sql("select enroll($1)", examCourse);
  await assert.rejects(sql("select answer_quiz($1,2)", exam), /Invalid quiz/);
  assert.deepEqual(await run("status"), {});
  const attempt = await run("start");
  assert.ok(attempt.remaining <= 60 && attempt.remaining > 0);
  assert.equal((await run("start")).id, attempt.id);
  assert.equal(attempt.questions.length, 2);
  assert.equal(JSON.stringify(attempt).includes("answer"), false);
  assert.ok((await run("save", attempt.id, 0, 1, 2)).flags[0]);
  await assert.rejects(run("save", attempt.id, 0, 1, 1), /Newer/);
  await assert.rejects(run("finish", attempt.id, 1), /every/);
  await db.exec(
    "reset role;update skillbox_private.quiz_runs set deadline=now()-interval '1 second'",
  );
  await login(student);
  assert.equal((await run("save", attempt.id, 1, 2, 1)).done, true);
  assert.deepEqual(
    await one(
      "select correct_count,expired,passed from attempts where id=$1",
      attempt.id,
    ),
    { correct_count: 1, expired: true, passed: false },
  );
  await assert.rejects(run("start"), /Refresh/);
  const retryId = (await run("start", randomUUID(), 1)).id;
  await run("save", retryId, 0, 1, 2);
  await run("save", retryId, 1, 2, 1);
  for (let i = 0; i < 2; i++)
    assert.equal((await run("finish", retryId, 2)).done, true);
  assert.equal(
    (await sql("select * from attempts where lesson=$1", exam)).length,
    2,
  );
  await assert.rejects(run("start", randomUUID(), 2), /limit/);
  for (let i = 0; i < 3; i++) {
    const free = await run("start", randomUUID(), i, 1, 0, practice);
    assert.equal(free.remaining, null);
    await run("save", free.id, 0, 1, 1, practice);
    await run("save", free.id, 1, 2, 2, practice);
    await run("finish", free.id, 2, 1, 0, practice);
  }
  await assert.rejects(run("start", randomUUID(), 3, 1, 0, practice), /limit/);
  await login(admin);
  await assert.rejects(
    sql("select prepare_erasure($1)", other),
    /permission denied/,
  );
  await db.exec("reset role;set role service_role");
  for (const held of [student, teacher, admin])
    await assert.rejects(sql("select prepare_erasure($1)", held), /review/);
  await login(other);
  await sql("select append_note($1,$2,20,'Erase')", article, randomUUID());
  const trash = (
    await one("select post_message($1,$2,'Erase') id", cid, randomUUID())
  ).id;
  const chat = (await one("select contact_teacher($1) id", cid)).id;
  await sql("select send_message($1,$2,'Erase')", chat, randomUUID());
  const avatar = other + "/test.jpg";
  await sql("insert into storage.objects values('avatars',$1)", avatar);
  await db.exec("reset role;set role service_role");
  for (let i = 0; i < 2; i++)
    assert.deepEqual(
      JSON.parse((await one("select prepare_erasure($1) val", other)).val),
      [{ path: avatar, bucket: "avatars" }],
    );
  await login(other);
  assert.deepEqual(await sql("select * from courses"), []);
  await db.exec("reset role");
  await assert.rejects(
    sql("delete from auth.users where id=$1", other),
    /files first/,
  );
  await sql("delete from storage.objects where name=$1", avatar);
  await sql("delete from auth.users where id=$1", other);
  for (const [table, col] of [
    ["profiles", "id"],
    ["notes", "student"],
    ["messages", "sender"],
    ["progress", "student"],
    ["notifications", "recipient"],
    ["thread_participants", "member"],
    ["enrollments", "student"],
  ])
    assert.deepEqual(
      await sql("select * from " + table + " where " + col + "=$1", other),
      [],
    );
  assert.deepEqual(
    await one("select author,body from posts where id=$1", trash),
    { author: null, body: "Deleted by author" },
  );
  await login(teacher);
  await assert.rejects(
    sql("select send_message($1,$2,'Closed')", chat, randomUUID()),
    /blocked/,
  );
  await login(admin);
  const paused = randomUUID(),
    oldSession = randomUUID(),
    freshSession = randomUUID();
  await db.exec("reset role");
  await sql("insert into auth.users values($1,'{}')", paused);
  await sql(
    "insert into auth.sessions(id,user_id) values($1,$2)",
    oldSession,
    paused,
  );
  await sql("insert into auth.mfa_factors values($1,'verified')", paused);
  const claims = async (session_id, aal = "aal2") =>
    sql(
      "select set_config('request.jwt.claims',$1,false)",
      JSON.stringify({ session_id, aal }),
    );
  await login(paused);
  await claims(oldSession);
  await sql("update profiles set visible=true");
  await sql(
    "insert into preferences(owner,ranked,push) values(auth.uid(),true,true)",
  );
  await assert.rejects(sql("update profiles set paused=true"), /permission/);
  await sql("select pause_account()");
  assert.deepEqual(await sql("select id from courses"), []);
  await assert.rejects(sql("select resume_account()"), /Fresh sign/);
  await db.exec("reset role");
  await sql(
    "insert into auth.sessions(id,user_id,created_at) values($1,$2,clock_timestamp()+interval '1 millisecond')",
    freshSession,
    paused,
  );
  await login(paused);
  await claims(freshSession, "aal1");
  await assert.rejects(sql("select resume_account()"), /Fresh sign/);
  await login(admin);
  await sql("select moderate($1,'suspend','review')", paused);
  await login(paused);
  await claims(freshSession);
  await assert.rejects(sql("select resume_account()"), /Fresh sign/);
  await login(admin);
  await sql("select moderate($1,'restore','reviewed')", paused);
  await login(paused);
  await sql("select resume_account()");
  assert.deepEqual(await one("select visible,paused from profiles"), {
    visible: false,
    paused: false,
  });
  assert.deepEqual(await one("select ranked,push from preferences"), {
    ranked: false,
    push: false,
  });
  await claims(oldSession);
  assert.deepEqual(await sql("select id from profiles"), []);
  await login(admin);
  await sql("select moderate($1,'suspend','testing')", student);
  await login(student);
  assert.deepEqual(await sql("select * from courses"), []);
  await assert.rejects(sql("select enroll($1)", cid), /unavailable/);
});
