import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test("SkillBOX database boundary", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
grant usage on schema auth to authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant insert,select,delete on storage.objects to authenticated;
create publication supabase_realtime;
`);
  const dir = "supabase/migrations/";
  for (const f of readdirSync(dir).sort())
    await db.exec(readFileSync(dir + f, "utf8"));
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
      "select proname from pg_proc where pronamespace='skillbox_rpc'::regnamespace and has_function_privilege('anon',oid,'execute')",
    ),
    [{ proname: "verify_certificate" }],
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
  await login(teacher);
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
  const { id: cid } = await one(
    "insert into courses(title) values('Algebra') returning id",
  );
  await login(student);
  assert.equal((await sql("select * from courses")).length, 0);
  await assert.rejects(sql("select enroll($1)", cid), /unavailable/);
  await login(teacher);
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
  await sql("select publish_course($1)", cid);
  await login(other);
  assert.equal((await sql("select * from lessons")).length, 0);
  assert.equal((await sql("select * from storage.objects")).length, 0);
  await assert.rejects(sql("select publish_course($1)", cid), /curriculum/);
  await login(student);
  for (let n = 0; n < 2; n++) await sql("select enroll($1)", cid);
  assert.equal((await sql("select * from enrollments")).length, 1);
  assert.equal((await sql("select * from storage.objects")).length, 0);
  await sql("select checkpoint($1,42,0,true)", article);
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
  await sql("select submit_work($1,'My solution')", task);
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
  await login(student);
  assert.equal((await sql("select * from certificates")).length, 1);
  assert.equal((await sql("select * from notifications")).length, 3);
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
  await sql("insert into preferences(ranked) values(true)");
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
  await sql("insert into group_members(circle) values($1)", circle);
  assert.equal((await sql("select * from group_posts")).length, 1);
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
  await sql("select moderate($1,'suspend','testing')", student);
  await login(student);
  assert.deepEqual(await sql("select * from courses"), []);
  await assert.rejects(sql("select enroll($1)", cid), /unavailable/);
});
