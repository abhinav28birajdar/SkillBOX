create function public.verify_certificate(credential uuid) returns text language sql stable security definer set search_path='' as $$
 select case when a.revoked_at is null then 'Issued · '||c.title||' · '||to_char(a.issued_at at time zone 'UTC','YYYY-MM-DD') else 'Revoked' end
 from public.certificates a join public.courses c on c.id=a.course where a.id=credential
$$;
revoke all on function public.verify_certificate(uuid) from public;
grant execute on function public.verify_certificate(uuid) to anon,authenticated;

create table public.posts(
 id uuid default gen_random_uuid() primary key,course uuid not null references public.courses,
 author uuid not null default auth.uid() references public.profiles, client_id uuid not null,
 parent uuid, body text not null check(length(trim(body)) between 1 and 4000),
 created_at timestamptz not null default now(), unique(author,client_id),unique(course,id),
 foreign key(course,parent) references public.posts(course,id)
);
create index course_feed on public.posts(course,created_at desc,id);
create index replies on public.posts(course,parent);
alter table public.posts enable row level security;
revoke all on public.posts from public,anon,authenticated;
grant select on public.posts to authenticated;
create policy class_members on public.posts for select to authenticated using(skillbox_private.member(course));

create function public.post_message(cid uuid,nonce uuid,content text,reply_to uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare pid uuid; target uuid;
begin
 if not skillbox_private.member(cid) then raise exception 'Course membership required'; end if;
 if reply_to is not null then
 select author into target from public.posts where id=reply_to and course=cid and parent is null;
 if not found then raise exception 'Discussion unavailable'; end if;
 else select teacher into target from public.courses where id=cid;
 end if;
 insert into public.posts(course,author,client_id,parent,body) values(cid,auth.uid(),nonce,reply_to,content)
 on conflict(author,client_id) do nothing returning id into pid;
 if not found then select id into pid from public.posts where author=auth.uid() and client_id=nonce and course=cid;
 elsif target<>auth.uid() then insert into public.notifications(recipient,course,body) values(target,cid,'Course discussion updated');
 end if;
 return pid;
end $$;
revoke all on function public.post_message(uuid,uuid,text,uuid) from public,anon;
grant execute on function public.post_message(uuid,uuid,text,uuid) to authenticated;
alter publication supabase_realtime add table public.posts;

create table public.study_items(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
 kind text not null check(kind in ('flashcard','code','mind-map','goal')),
 title text not null check(length(trim(title)) between 1 and 120),
 body text not null check(length(trim(body)) between 1 and 50000),created_at timestamptz not null default now()
);
create index study_library on public.study_items(owner_id,kind,created_at desc);
alter table public.study_items enable row level security;
revoke all on public.study_items from public,anon,authenticated;
grant select,insert(kind,title,body),update(title,body),delete on public.study_items to authenticated;
create policy private_library on public.study_items for all to authenticated
 using(owner_id=auth.uid() and skillbox_private.active()) with check(owner_id=auth.uid() and skillbox_private.active());

create table public.bookmarks(
 student uuid default auth.uid() references public.profiles on delete cascade,
 lesson uuid references public.lessons,seconds int not null default 0 check(seconds between 0 and 86400),
 primary key(student,lesson)
);
create index lesson_marks on public.bookmarks(lesson);
alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from public,anon,authenticated;
grant select,insert(lesson,seconds),delete on public.bookmarks to authenticated;
create policy own_bookmarks on public.bookmarks for all to authenticated using(
 student=auth.uid() and skillbox_private.active() and exists(select from public.lessons where id=lesson))
 with check(student=auth.uid() and skillbox_private.active() and exists(select from public.lessons where id=lesson));

create function public.handle_ticket(ticket uuid, resolution text, explanation text) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
 if not skillbox_private.active('admin') or resolution not in ('resolved','dismissed') then raise exception 'Administrator required'; end if;
 update public.tickets set status=resolution where id=ticket and status='open' returning author into uid;
 if not found then raise exception 'Ticket unavailable'; end if;
 insert into public.audit_log(actor,subject,action,reason) values(auth.uid(),ticket,resolution,explanation);
 insert into public.notifications(recipient,body) values(uid,'Support request '||resolution);
end $$;
revoke all on function public.handle_ticket(uuid,text,text) from public,anon;
grant execute on function public.handle_ticket(uuid,text,text) to authenticated;
create function skillbox_private.enrollment_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.notifications(recipient,course,body) values(new.student,new.course,'Enrollment confirmed');
 return new;
end $$;
create trigger enrollment_notice after insert on public.enrollments for each row execute function skillbox_private.enrollment_notice();
create index notification_course_fk on public.notifications(course);
create index notification_thread_fk on public.notifications(thread);
create index certificates_owner on public.certificates(student);
create index student_work on public.submissions(student);
create index course_wishes on public.wishlist(course);
