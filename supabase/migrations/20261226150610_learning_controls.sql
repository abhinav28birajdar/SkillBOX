-- Archive hides a course from discovery and new enrollments. Existing learners keep access.
create or replace function skillbox_private.enrolled(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select skillbox_private.active() and exists(select from public.enrollments e join public.courses c on c.id=e.course
 where e.course=cid and e.student=auth.uid() and c.status in ('published','archived'))
$$;
alter policy catalog on public.courses using(status='published' or teacher=auth.uid() or (status='archived' and skillbox_private.enrolled(id)));
create function skillbox_rpc.archive_course(cid uuid, archived boolean, reason text) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.courses set status=case when archived then 'archived' else 'published' end
 where id=cid and skillbox_private.owns(cid) and status=case when archived then 'published' else 'archived' end;
 if not found then raise exception 'Course unavailable';end if;
 insert into public.audit_log(actor,subject,action,reason) values(auth.uid(),cid,case when archived then 'archive' else 'restore_course' end,reason);
end $$;
create function public.archive_course(cid uuid,archived boolean,reason text) returns void language sql security invoker set search_path='' as $$select skillbox_rpc.archive_course($1,$2,$3)$$;

alter table public.preferences add column recent text[] not null default '{}' check(cardinality(recent)<=8 and octet_length(recent::text)<4096);
grant insert(recent),update(recent) on public.preferences to authenticated;

create table public.quiz_drafts(
 lesson uuid references public.lessons on delete cascade, student uuid default auth.uid() references public.profiles on delete cascade,
 choice int check(choice between 1 and 8), flagged boolean not null default false, primary key(lesson,student)
);
create index my_quiz_drafts on public.quiz_drafts(student);
alter table public.quiz_drafts enable row level security;
revoke all on public.quiz_drafts from public,anon,authenticated;
grant select,insert(lesson,student,choice,flagged),update(lesson,student,choice,flagged),delete on public.quiz_drafts to authenticated;
create policy quiz_owner on public.quiz_drafts for all to authenticated using(student=auth.uid() and exists(select from public.lessons l where l.id=lesson and l.kind='quiz' and skillbox_private.enrolled(l.course)));
create function skillbox_private.clear_draft() returns trigger language plpgsql security definer set search_path='' as $$
begin delete from public.quiz_drafts where lesson=new.lesson and student=new.student;return new;end $$;
revoke execute on function skillbox_private.clear_draft() from public,anon,authenticated;
create trigger clear_quiz after insert on public.attempts for each row execute function skillbox_private.clear_draft();

grant update(deadline) on public.lessons to authenticated;
create policy assignment_due on public.lessons for update to authenticated using(kind='assignment' and skillbox_private.owns(course))
 with check(kind='assignment' and skillbox_private.owns(course) and (deadline is null or deadline>now()));

create function public.thread_summary() returns table(tid uuid,unread bigint,latest timestamptz) language sql stable security invoker set search_path='' as $$
 select p.thread,count(m.id) filter(where m.sender<>auth.uid() and m.id>p.last_read),max(m.created_at)
 from public.thread_participants p left join public.messages m on m.thread=p.thread where p.member=auth.uid() group by p.thread,p.last_read
$$;

-- Only members can upload, and only a committed message or submission can grant a peer read access.
alter table public.messages add column attachment text;
alter table public.submissions add column attachment text;
create unique index message_file on public.messages(attachment) where attachment is not null;
create unique index submission_file on public.submissions(attachment) where attachment is not null;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('attachments','attachments',false,10000000,array['application/pdf','image/jpeg','image/png']);
create policy attach_member on storage.objects for insert to authenticated with check(
 bucket_id='attachments' and split_part(name,'/',1)=auth.uid()::text
 and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}/[a-f0-9-]{36}[.](pdf|png|jpg)$'
 and (exists(select from public.threads t where t.id::text=split_part(storage.objects.name,'/',2))
 or exists(select from public.lessons l where l.id::text=split_part(storage.objects.name,'/',2) and l.kind='assignment' and skillbox_private.enrolled(l.course))));
create policy attachment_reader on storage.objects for select to authenticated using(
 bucket_id='attachments' and skillbox_private.active() and (
 exists(select from public.messages m where m.attachment=storage.objects.name)
 or exists(select from public.submissions s where s.attachment=storage.objects.name)));
create function skillbox_rpc.send_file(tid uuid,nonce uuid,content text,object_path text) returns bigint language plpgsql security definer set search_path='' as $$
declare mid bigint;
begin
 if object_path is null or object_path not like auth.uid()::text||'/'||tid::text||'/%' or not exists(select from storage.objects where bucket_id='attachments' and name=object_path) then raise exception 'Invalid attachment';end if;
 mid:=skillbox_rpc.send_message(tid,nonce,content);
 update public.messages set attachment=object_path where id=mid and sender=auth.uid() and thread=tid and body=content and (attachment is null or attachment=object_path) and created_at=now();
 if not found and not exists(select from public.messages where id=mid and sender=auth.uid() and attachment=object_path and body=content) then raise exception 'Message conflict';end if;
 return mid;
end $$;
create function public.send_file(tid uuid,nonce uuid,content text,object_path text) returns bigint language sql security invoker set search_path='' as $$select skillbox_rpc.send_file($1,$2,$3,$4)$$;
create function skillbox_rpc.submit_file(lid uuid,response text,object_path text) returns void language plpgsql security definer set search_path='' as $$
begin
 if object_path is null or object_path not like auth.uid()::text||'/'||lid::text||'/%' or not exists(select from storage.objects where bucket_id='attachments' and name=object_path) then raise exception 'Invalid attachment';end if;
 perform skillbox_rpc.submit_work(lid,response);
 update public.submissions set attachment=object_path where lesson=lid and student=auth.uid();
end $$;
create function public.submit_file(lid uuid,response text,object_path text) returns void language sql security invoker set search_path='' as $$select skillbox_rpc.submit_file($1,$2,$3)$$;
create function skillbox_private.clear_submission_file() returns trigger language plpgsql set search_path='' as $$
begin new.attachment:=null;return new;end $$;
create trigger clear_submission_file before update of body on public.submissions for each row execute function skillbox_private.clear_submission_file();
revoke execute on function skillbox_private.clear_submission_file() from public,anon,authenticated;
revoke execute on function public.thread_summary(),public.archive_course(uuid,boolean,text),skillbox_rpc.archive_course(uuid,boolean,text),public.send_file(uuid,uuid,text,text),skillbox_rpc.send_file(uuid,uuid,text,text),public.submit_file(uuid,text,text),skillbox_rpc.submit_file(uuid,text,text) from public,anon;
grant execute on function public.thread_summary(),public.archive_course(uuid,boolean,text),skillbox_rpc.archive_course(uuid,boolean,text),public.send_file(uuid,uuid,text,text),skillbox_rpc.send_file(uuid,uuid,text,text),public.submit_file(uuid,text,text),skillbox_rpc.submit_file(uuid,text,text) to authenticated;
notify pgrst,'reload schema';

-- Class reminders follow booking changes and are removed on cancellation.
alter table public.reminders add column booking uuid unique references public.reservations on delete cascade;
create function skillbox_private.sync_class_reminders() returns trigger language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
 if tg_table_name='reservations' then sid:=new.session_id; else sid:=new.id;end if;
 delete from public.reminders m using public.reservations r,public.live_sessions s
 where r.session_id=sid and s.id=sid and s.cancelled and m.booking=r.id and not m.delivered;
 insert into public.reminders(owner,title,due_at,booking)
 select r.student,left('Class · '||s.title,120),greatest(now(),s.scheduled_at-interval '15 minutes'),r.id
 from public.reservations r join public.live_sessions s on s.id=r.session_id
 left join public.preferences p on p.owner=r.student
 where s.id=sid and not s.cancelled and s.scheduled_at>now() and coalesce(p.classes,true)
 and (tg_table_name<>'reservations' or r.id=new.id)
 on conflict (booking) do update set title=excluded.title,due_at=excluded.due_at,delivered=false;
 return new;
end $$;
create trigger booked_reminder after insert on public.reservations for each row execute function skillbox_private.sync_class_reminders();
create trigger reschedule_reminder after update of scheduled_at,cancelled on public.live_sessions for each row execute function skillbox_private.sync_class_reminders();
revoke execute on function skillbox_private.sync_class_reminders() from public,anon,authenticated;
alter table public.reservations add column attended boolean;
grant update(attended) on public.reservations to authenticated;
create policy record_attendance on public.reservations for update to authenticated using(exists(
 select from public.live_sessions s where s.id=session_id and s.scheduled_at<=now() and not s.cancelled and skillbox_private.owns(s.course)));
alter policy cancel on public.reservations using(student=auth.uid() and exists(select from public.live_sessions s where s.id=session_id and s.scheduled_at>now()));
create function skillbox_private.validate_schedule() returns trigger language plpgsql set search_path='' as $$
begin
 if new.scheduled_at<=now() or (tg_op='UPDATE' and (old.cancelled or old.scheduled_at<=now())) then raise exception 'Choose an upcoming class';end if;
 return new;
end $$;
create trigger schedule_boundary before insert or update on public.live_sessions for each row execute function skillbox_private.validate_schedule();
revoke execute on function skillbox_private.validate_schedule() from public,anon,authenticated;
create or replace function public.collect_reminders() returns void language sql security invoker set search_path='' as $$ select skillbox_rpc.collect_reminders() $$;
create or replace function skillbox_rpc.collect_reminders() returns void language plpgsql security definer set search_path='' as $$
begin
 if not skillbox_private.active() then raise exception 'Sign in required';end if;
 with due as (update public.reminders set delivered=true where owner=auth.uid() and not delivered and due_at<=now() returning owner,title,booking)
 insert into public.notifications(recipient,body) select d.owner,d.title from due d left join public.preferences p on p.owner=d.owner where d.booking is null or coalesce(p.classes,true);
end $$;
notify pgrst,'reload schema';
