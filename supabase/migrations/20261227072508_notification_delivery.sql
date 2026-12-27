-- Delivery requires explicit operator and per-device opt-in.
alter table public.platform_settings add column push_enabled boolean not null default false;
alter table public.notifications add column class_id uuid references public.live_sessions on delete set null,
 add column assignment uuid references public.lessons on delete set null;
create index class_notice on public.notifications(class_id) where class_id is not null;
create index assignment_notice on public.notifications(assignment) where assignment is not null;
create table skillbox_private.devices(
 installation uuid primary key, owner uuid not null references public.profiles on delete cascade,
 session_id uuid not null, token text unique not null check(length(token)<=256 and token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
 refreshed timestamptz not null default now()
);
create index owner_devices on skillbox_private.devices(owner);
create table skillbox_private.deliveries(
 id uuid primary key default gen_random_uuid(), event uuid not null references public.notifications on delete cascade,
 installation uuid not null references skillbox_private.devices on delete cascade,
 state text not null default 'pending' check(state in ('pending','sending','receipt','checking','delivered','failed','unknown','cancelled')),
 ticket text, attempts int not null default 0, due timestamptz not null default now(), lease uuid,
 unique(event,installation)
);
create index delivery_install on skillbox_private.deliveries(installation);
create index delivery_due on skillbox_private.deliveries(state,due);
alter table skillbox_private.devices enable row level security;
alter table skillbox_private.deliveries enable row level security;
revoke all on skillbox_private.devices,skillbox_private.deliveries from public,anon,authenticated;
create policy deny_devices on skillbox_private.devices as restrictive for all to authenticated,anon using(false) with check(false);
create policy deny_deliveries on skillbox_private.deliveries as restrictive for all to authenticated,anon using(false) with check(false);

create function skillbox_rpc.register_device(device uuid,push_token text) returns void language plpgsql security definer set search_path='' as $$
declare sid uuid:= (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id')::uuid;
begin
 if not skillbox_private.active() then raise exception 'Sign in required';end if;
 if push_token='' then delete from skillbox_private.devices where installation=device and owner=auth.uid();return;end if;
 if not exists(select from public.platform_settings where push_enabled) or not exists(select from auth.sessions where id=sid and user_id=auth.uid()) then raise exception 'Push unavailable';end if;
 delete from skillbox_private.devices where installation=device and (owner<>auth.uid() or token<>push_token);
 if exists(select from public.preferences where owner=auth.uid() and not push) then raise exception 'Push preference is off';end if;
 if (select count(*) from skillbox_private.devices where owner=auth.uid() and installation<>device)>=10 then raise exception 'Device limit';end if;
 insert into skillbox_private.devices(installation,owner,session_id,token) values(device,auth.uid(),sid,push_token)
 on conflict(installation) do update set refreshed=now(),session_id=sid where skillbox_private.devices.owner=auth.uid() and skillbox_private.devices.token=push_token;
 if not found then raise exception 'Device changed';end if;
 insert into public.preferences(owner,push) values(auth.uid(),true) on conflict(owner) do nothing;
end $$;
create function public.register_device(device uuid,push_token text) returns void language sql security invoker set search_path='' as $$ select skillbox_rpc.register_device($1,$2) $$;
revoke execute on function public.register_device(uuid,text),skillbox_rpc.register_device(uuid,text) from public,anon,authenticated;
grant execute on function public.register_device(uuid,text),skillbox_rpc.register_device(uuid,text) to authenticated;

create function skillbox_private.enqueue_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into skillbox_private.deliveries(event,installation)
 select new.id,d.installation from skillbox_private.devices d join public.preferences p on p.owner=d.owner
 where d.owner=new.recipient and p.push and exists(select from public.platform_settings where push_enabled) on conflict do nothing;
 return new;
end $$;
create trigger queue_notice after insert on public.notifications for each row execute function skillbox_private.enqueue_notice();
revoke execute on function skillbox_private.enqueue_notice() from public,anon,authenticated;

create or replace function skillbox_private.filter_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.thread is not null and exists(select from public.thread_settings where owner=new.recipient and thread=new.thread and (blocked or muted)) then return null;end if;
 if exists(select from public.preferences where owner=new.recipient and case when new.thread is not null then not messages when new.class_id is not null then not classes when new.course is not null then not learning else false end) then return null;end if;
 return new;
end $$;
create or replace function skillbox_private.class_update() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.cancelled is distinct from old.cancelled or new.scheduled_at is distinct from old.scheduled_at then
 insert into public.notifications(recipient,course,class_id,body)
 select student,new.course,new.id,case when new.cancelled then 'Class cancelled · ' else 'Schedule updated · ' end||new.title
 from public.reservations where session_id=new.id;
 end if;
 return new;
end $$;
create function skillbox_private.due_notices(person uuid) returns void language sql security definer set search_path='' as $$
 with due as (update public.reminders set delivered=true where id in
  (select id from public.reminders where (person is null or owner=person) and not delivered and due_at<=now() order by due_at limit 100 for update skip locked)
 returning owner,title,booking)
 insert into public.notifications(recipient,body,class_id)
 select d.owner,d.title,r.session_id from due d left join public.reservations r on r.id=d.booking where d.booking is null or r.id is not null
$$;
revoke execute on function skillbox_private.due_notices(uuid) from public,anon,authenticated;
create or replace function skillbox_rpc.collect_reminders() returns void language plpgsql security definer set search_path='' as $$
begin
 if not skillbox_private.active() then raise exception 'Sign in required';end if;
 perform skillbox_private.due_notices(auth.uid());
end $$;

create function skillbox_rpc.next_delivery() returns text language plpgsql security definer set search_path='' as $$
declare j record; key uuid:=gen_random_uuid();
begin
 if not exists(select from public.platform_settings where push_enabled) then return '{}';end if;
 perform skillbox_private.due_notices(null);
 delete from skillbox_private.devices d where d.refreshed<now()-interval '30 days' or not exists(select from auth.sessions s where s.id=d.session_id and s.user_id=d.owner);
 -- Never automatically resend after an ambiguous provider response.
 update skillbox_private.deliveries set state='unknown' where state='sending' and due<now();
 update skillbox_private.deliveries set state='receipt' where state='checking' and due<now();
 for j in
  select o.id,o.state,o.event,d.token,n.created_at,n.seen,n.thread,n.course,n.class_id,p.*,u.suspended,
  extract(hour from now() at time zone p.timezone)::int as h
  from skillbox_private.deliveries o join skillbox_private.devices d using(installation)
  join public.notifications n on n.id=o.event and n.recipient=d.owner join public.preferences p on p.owner=d.owner
  join public.profiles u on u.id=d.owner where o.state in ('pending','receipt') and o.due<=now()
  order by o.due,o.id limit 40 for update of o skip locked
 loop
  if j.created_at<now()-interval '24 hours' or j.suspended or not j.push or (j.state='pending' and (j.seen
    or (j.thread is not null and (not j.messages or exists(select from public.thread_settings where owner=j.owner and thread=j.thread and (muted or blocked))))
    or (j.class_id is not null and not j.classes) or (j.course is not null and j.thread is null and j.class_id is null and not j.learning))) then
   update skillbox_private.deliveries set state='cancelled' where id=j.id;
  elsif j.state='pending' and (case when j.quiet_start<=j.quiet_end then j.h>=j.quiet_start and j.h<j.quiet_end else j.h>=j.quiet_start or j.h<j.quiet_end end) then
   update skillbox_private.deliveries set due=now()+interval '10 minutes' where id=j.id;
  else
   update skillbox_private.deliveries set lease=key,due=now()+interval '3 minutes',attempts=attempts+1,state=case when j.state='pending' then 'sending' else 'checking' end where id=j.id;
   return jsonb_build_object('id',j.id,'lease',key,'event',j.event,'token',j.token,'ticket',(select ticket from skillbox_private.deliveries where id=j.id))::text;
  end if;
 end loop;
 return '{}';
end $$;
create function public.next_delivery() returns text language sql security invoker set search_path='' as $$ select skillbox_rpc.next_delivery() $$;
revoke execute on function public.next_delivery(),skillbox_rpc.next_delivery() from public,anon,authenticated;
grant execute on function public.next_delivery(),skillbox_rpc.next_delivery() to service_role;

create function skillbox_rpc.delivery_result(job uuid,claim uuid,outcome text,receipt text) returns void language plpgsql security definer set search_path='' as $$
declare j skillbox_private.deliveries;
begin
 select * into j from skillbox_private.deliveries where id=job and lease=claim and state in ('sending','checking') for update;
 if not found then raise exception 'Expired delivery lease';end if;
 if outcome='invalid' then delete from skillbox_private.devices where installation=j.installation;return;end if;
 if outcome='ticket' and j.state='sending' and length(receipt) between 1 and 200 then
  update skillbox_private.deliveries set ticket=receipt,state='receipt',due=now()+interval '15 minutes',attempts=0 where id=job;
 elsif outcome='retry' and j.attempts<6 then
  update skillbox_private.deliveries set state=case when ticket is null then 'pending' else 'receipt' end,due=now()+make_interval(secs=>30*power(2,j.attempts)) where id=job;
 elsif outcome='delivered' and j.state='checking' then update skillbox_private.deliveries set state='delivered' where id=job;
 elsif outcome in ('unknown','failed','retry') then update skillbox_private.deliveries set state=case when outcome='unknown' then 'unknown' else 'failed' end where id=job;
 else raise exception 'Invalid delivery result';end if;
end $$;
create function public.delivery_result(job uuid,claim uuid,outcome text,receipt text) returns void language sql security invoker set search_path='' as $$ select skillbox_rpc.delivery_result($1,$2,$3,$4) $$;
revoke execute on function public.delivery_result(uuid,uuid,text,text),skillbox_rpc.delivery_result(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.delivery_result(uuid,uuid,text,text),skillbox_rpc.delivery_result(uuid,uuid,text,text) to service_role;

notify pgrst,'reload schema';
create or replace function skillbox_rpc.grade(lid uuid,sid uuid,points int,comments text) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
 select course into cid from public.lessons where id=lid and skillbox_private.owns(course);
 if not found or sid=auth.uid() or points is null then raise exception 'Instructor required'; end if;
 update public.submissions set score=points,feedback=comments where lesson=lid and student=sid and score is null;
 if not found then raise exception 'Submission unavailable'; end if;
 insert into public.notifications(recipient,body,course,assignment) values(sid,'Assignment graded',cid,lid);
 if points>=60 then perform skillbox_private.finish(cid,lid,sid); end if;
end $$;
alter table public.notifications add column milestone boolean not null default false;
create function skillbox_private.achievement_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare total int; assessments int; title text;
begin
 perform from public.profiles where id=new.owner for update;
 select count(*),count(*) filter(where xp=25) into total,assessments from public.awards where owner=new.owner;
 title:=case when total=1 then 'First lesson' when total=10 then 'Ten lessons' when new.xp=25 and assessments=5 then 'Assessment specialist' end;
 if title is not null and not exists(select from public.preferences where owner=new.owner and not learning) then
 insert into public.notifications(recipient,body,milestone) values(new.owner,'Badge earned · '||title,true);
 end if;
 return new;
end $$;
revoke execute on function skillbox_private.achievement_notice() from public,anon,authenticated;
create trigger achievement_notice after insert on public.awards for each row execute function skillbox_private.achievement_notice();
notify pgrst,'reload schema';
