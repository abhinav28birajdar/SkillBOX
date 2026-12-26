create table skillbox_private.answers(lesson uuid primary key references public.lessons, answer integer not null);
alter table skillbox_private.answers enable row level security;
revoke all on skillbox_private.answers from public, anon, authenticated;
create table public.attempts (
 id uuid primary key default gen_random_uuid(), lesson uuid not null references public.lessons,
 student uuid not null references public.profiles, choice integer not null, passed boolean not null,
 created_at timestamptz not null default now()
);
create index attempts_history on public.attempts(student,lesson);
create table public.certificates (
 id uuid primary key default gen_random_uuid(), course uuid not null, student uuid not null,
 issued_at timestamptz not null default now(), revoked_at timestamptz,
 unique(course,student), foreign key(course,student) references public.enrollments
);
create table public.submissions (
 lesson uuid references public.lessons, student uuid references public.profiles, body text not null,
 score int check(score between 0 and 100), feedback text, primary key(lesson,student)
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), recipient uuid not null references public.profiles,
 body text not null, course uuid references public.courses, seen boolean not null default false,
 created_at timestamptz not null default now()
);
create index inbox on public.notifications(recipient,created_at desc);
do $$ declare t text; begin
 foreach t in array array['certificates','attempts','submissions','notifications'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated, public',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy active_account on public.%I as restrictive for all to authenticated using (skillbox_private.active())',t);
 end loop;
end $$;
create policy own on public.attempts for select using(student=auth.uid());
create policy own on public.certificates for select using(student=auth.uid());
create policy access on public.submissions for select using(student=auth.uid() or exists(select from public.lessons where id=lesson and skillbox_private.owns(course)));
create policy own on public.notifications for all using(recipient=auth.uid());
grant update(seen) on public.notifications to authenticated;

create function public.add_lesson(cid uuid, section text, heading text, content text, mode text default 'article', options text[] default null, solution int default null, object_path text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare lid uuid;
begin
 perform from public.courses where id=cid and status='draft' and skillbox_private.owns(cid) for update;
 if not found then raise exception 'Draft required'; end if;
 if mode='quiz' and (solution is null or solution<1 or solution>cardinality(options)) then raise exception 'Invalid answer'; end if;
 if mode in ('video','document') and not exists(select from storage.objects where bucket_id='lessons' and name=object_path) then raise exception 'Missing file'; end if;
 insert into public.lessons(course,module,title,position,kind,body,choices,media)
 select cid,section,heading,coalesce(max(position),0)+1,mode,content,options,object_path from public.lessons where course=cid returning id into lid;
 if mode='quiz' then insert into skillbox_private.answers values(lid,solution); end if;
 return lid;
end $$;
create function public.publish_course(cid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.courses set status='published',step=5 where id=cid and skillbox_private.owns(cid) and status='draft'
 and trim(description)<>'' and exists(select from public.lessons where course=cid);
 if not found then raise exception 'Owned draft, description and curriculum required'; end if;
end $$;

create function skillbox_private.finish(cid uuid, lid uuid, sid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform from public.enrollments where course=cid and student=sid for update;
 if not found then raise exception 'No enrollment'; end if;
 insert into public.progress(student,lesson,seconds,completed) values(sid,lid,0,true)
 on conflict(student,lesson) do update set completed=true,revision=public.progress.revision+1,updated_at=now() where not public.progress.completed;
 if not exists(select from public.lessons l where l.course=cid and not exists(select from public.progress p where p.lesson=l.id and p.student=sid and p.completed)) then
 insert into public.certificates(course,student) values(cid,sid) on conflict do nothing;
 if found then insert into public.notifications(recipient,body,course) values(sid,'Certificate issued',cid); end if;
 end if;
end $$;
revoke all on function skillbox_private.finish(uuid,uuid,uuid) from public, anon, authenticated;
create function public.checkpoint(lid uuid, elapsed int, expected bigint, done boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
 select course into cid from public.lessons where id=lid and kind in ('video','article','document') and skillbox_private.enrolled(course);
 if not found then raise exception 'Lesson unavailable'; end if;
 perform from public.enrollments where course=cid and student=auth.uid() for update;
 if expected is distinct from coalesce((select revision from public.progress where lesson=lid and student=auth.uid()),0) then raise exception 'Refresh progress'; end if;
 insert into public.progress(student,lesson,seconds) values(auth.uid(),lid,elapsed)
 on conflict(student,lesson) do update set seconds=elapsed,revision=public.progress.revision+1,updated_at=now();
 if done then perform skillbox_private.finish(cid,lid,auth.uid()); end if;
end $$;
create function public.answer_quiz(lid uuid, selection int) returns boolean language plpgsql security definer set search_path='' as $$
declare cid uuid; correct boolean;
begin
 select l.course, a.answer=selection into cid,correct from public.lessons l join skillbox_private.answers a on a.lesson=l.id
 where l.id=lid and skillbox_private.enrolled(l.course) and selection between 1 and cardinality(l.choices);
 if not found then raise exception 'Invalid quiz'; end if;
 perform from public.enrollments where course=cid and student=auth.uid() for update;
 if (select count(*) from public.attempts where student=auth.uid() and lesson=lid)>=3 then raise exception 'Attempt limit'; end if;
 insert into public.attempts(lesson,student,choice,passed) values(lid,auth.uid(),selection,correct);
 if correct then perform skillbox_private.finish(cid,lid,auth.uid()); end if;
 return correct;
end $$;
create function public.submit_work(lid uuid, response text) returns void language plpgsql security definer set search_path='' as $$
begin
 if trim(response)='' or not exists(select from public.lessons where id=lid and kind='assignment' and skillbox_private.enrolled(course) and (deadline is null or deadline>=now())) then raise exception 'Submission unavailable'; end if;
 insert into public.submissions(lesson,student,body) values(lid,auth.uid(),response) on conflict(lesson,student) do update set body=response,score=null,feedback=null where coalesce(public.submissions.score,0)<60;
 if not found then raise exception 'Already passed'; end if;
end $$;
create function public.grade(lid uuid,sid uuid,points int,comments text) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
 select course into cid from public.lessons where id=lid and skillbox_private.owns(course);
 if not found or sid=auth.uid() or points is null then raise exception 'Instructor required'; end if;
 update public.submissions set score=points,feedback=comments where lesson=lid and student=sid and score is null;
 if not found then raise exception 'Submission unavailable'; end if;
 insert into public.notifications(recipient,body,course) values(sid,'Assignment graded',cid);
 if points>=60 then perform skillbox_private.finish(cid,lid,sid); end if;
end $$;
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p where pronamespace='public'::regnamespace and proname in ('add_lesson','publish_course','checkpoint','answer_quiz','submit_work','grade') loop
 execute format('revoke execute on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('lessons','lessons',false,50000000,array['video/mp4','application/pdf']),
 ('avatars','avatars',false,2000000,array['image/jpeg','image/png']);
create policy upload_lessons on storage.objects for insert to authenticated with check(bucket_id='lessons' and exists(select from public.courses where courses.id::text=split_part(storage.objects.name,'/',1) and status='draft' and skillbox_private.owns(id)));
create policy read_lessons on storage.objects for select to authenticated using(bucket_id='lessons' and exists(select from public.courses where courses.id::text=split_part(storage.objects.name,'/',1) and skillbox_private.member(id)));
create policy avatar on storage.objects for all to authenticated using(bucket_id='avatars' and split_part(name,'/',1)=auth.uid()::text and skillbox_private.active()) with check(bucket_id='avatars' and split_part(name,'/',1)=auth.uid()::text and skillbox_private.active());
alter publication supabase_realtime add table public.progress,public.notifications;
