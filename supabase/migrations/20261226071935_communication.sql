create table public.threads(
 id uuid primary key default gen_random_uuid(), course uuid references public.courses not null,
 student uuid references public.profiles not null, unique(course,student)
);
create table public.thread_participants(
 thread uuid references public.threads, member uuid references public.profiles,
 last_read bigint not null default 0, primary key(thread,member)
);
create index member_threads on public.thread_participants(member);
create table public.messages(
 id bigint generated always as identity primary key, thread uuid not null references public.threads,
 sender uuid not null references public.profiles, client_id uuid not null, body text not null check(length(trim(body)) between 1 and 4000),
 created_at timestamptz not null default now(),unique(sender,client_id)
);
create index thread_history on public.messages(thread,id desc);
create table public.live_sessions(
 id uuid primary key default gen_random_uuid(),course uuid references public.courses not null,
 title text not null check(trim(title)<>''),scheduled_at timestamptz not null,capacity int not null check(capacity between 1 and 500),cancelled boolean not null default false
);
create index schedule on public.live_sessions(course,scheduled_at);
create table public.reservations(
 id uuid primary key default gen_random_uuid(),session_id uuid not null references public.live_sessions,
 student uuid not null references public.profiles,unique(session_id,student)
);
create index booked on public.reservations(student);
do $$ declare t text; begin
 foreach t in array array['threads','thread_participants','messages','live_sessions','reservations'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated, public',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy active_account on public.%I as restrictive for all to authenticated using (skillbox_private.active())',t);
 end loop;
end $$;
create policy participants on public.thread_participants for select using(member=auth.uid());
create policy threads on public.threads for select using(skillbox_private.member(course) and exists(select from public.thread_participants p where p.thread=threads.id));
create policy history on public.messages for select using(exists(select from public.threads t where t.id=messages.thread));
create policy schedule on public.live_sessions for select using(skillbox_private.member(course));
create policy host on public.live_sessions for all using(skillbox_private.owns(course)) with check(skillbox_private.owns(course));
grant insert(course,title,scheduled_at,capacity),update(scheduled_at,cancelled) on public.live_sessions to authenticated;
create policy bookings on public.reservations for select using(student=auth.uid() or exists(select from public.live_sessions s where s.id=session_id and skillbox_private.owns(s.course)));
create policy cancel on public.reservations for delete using(student=auth.uid());
grant delete on public.reservations to authenticated;
create function public.reserve(sid uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare seats int; rid uuid;
begin
 select capacity into seats from public.live_sessions where id=sid and scheduled_at>now() and not cancelled and skillbox_private.enrolled(course) for update;
 if not found then raise exception 'Class unavailable'; end if;
 select id into rid from public.reservations where session_id=sid and student=auth.uid();
 if found then return rid; end if;
 if (select count(*) from public.reservations where session_id=sid)>=seats then raise exception 'Class full'; end if;
 insert into public.reservations(session_id,student) values(sid,auth.uid()) returning id into rid;
 return rid;
end $$;
create function public.contact_teacher(cid uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare tid uuid;
begin
 if not skillbox_private.enrolled(cid) then raise exception 'Enrollment required'; end if;
 insert into public.threads(course,student) values(cid,auth.uid()) on conflict(course,student) do update set course=cid returning id into tid;
 insert into public.thread_participants(thread,member) select tid,teacher from public.courses where id=cid on conflict do nothing;
 insert into public.thread_participants(thread,member) values(tid,auth.uid()) on conflict do nothing;
 return tid;
end $$;
create function public.send_message(tid uuid, nonce uuid, content text) returns bigint language plpgsql security definer set search_path='' as $$
declare mid bigint; cid uuid;
begin
 select course into cid from public.threads where id=tid and skillbox_private.member(course) and exists(select from public.thread_participants where thread=tid and member=auth.uid()) for update;
 if not found then raise exception 'Conversation unavailable'; end if;
 insert into public.messages(thread,sender,client_id,body) values(tid,auth.uid(),nonce,content) on conflict do nothing returning id into mid;
 if found then
 insert into public.notifications(recipient,course,body,thread) select member,cid,'New message',tid from public.thread_participants where thread=tid and member<>auth.uid();
 else select id into mid from public.messages where sender=auth.uid() and client_id=nonce and thread=tid;
 end if;
 return mid;
end $$;
alter table public.notifications add column thread uuid references public.threads;
create function public.mark_read(tid uuid, mid bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if skillbox_private.active() and exists(select from public.messages where id=mid and thread=tid) then
 update public.thread_participants set last_read=greatest(last_read,mid) where member=auth.uid() and thread=tid;
 end if;
end $$;
revoke execute on function public.contact_teacher(uuid),public.send_message(uuid,uuid,text),public.reserve(uuid),public.mark_read(uuid,bigint) from public,anon;
grant execute on function public.contact_teacher(uuid),public.send_message(uuid,uuid,text),public.reserve(uuid),public.mark_read(uuid,bigint) to authenticated;
alter publication supabase_realtime add table public.messages,public.live_sessions;
