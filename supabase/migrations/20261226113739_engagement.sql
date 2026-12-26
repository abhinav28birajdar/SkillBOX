-- Personal settings are intentionally separate from directory profiles.
create table public.preferences (
 owner uuid primary key default auth.uid() references public.profiles on delete cascade,
 ranked boolean not null default false, messages boolean not null default true,
 learning boolean not null default true, classes boolean not null default true,
 push boolean not null default false, timezone text not null default 'UTC' check(length(timezone) between 1 and 80),
 quiet_start integer not null default 22 check(quiet_start between 0 and 23),
 quiet_end integer not null default 7 check(quiet_end between 0 and 23)
);
create table public.reminders(
 id uuid primary key default gen_random_uuid(), owner uuid not null default auth.uid() references public.profiles on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120), due_at timestamptz not null,
 delivered boolean not null default false
);
create index upcoming_reminders on public.reminders(owner,due_at);
create index pending_reminders on public.reminders(due_at) where not delivered;
create table public.thread_settings(
 owner uuid default auth.uid(),thread uuid, muted boolean not null default false,blocked boolean not null default false,
 primary key(owner,thread),foreign key(thread,owner) references public.thread_participants(thread,member) on delete cascade
);
create table public.invitations(
 owner uuid primary key default auth.uid() references public.profiles on delete cascade,
 code uuid not null unique default gen_random_uuid(), redemptions integer not null default 0
);
create table public.referrals(
 owner uuid primary key references public.profiles on delete cascade,
 inviter uuid not null references public.profiles on delete cascade,
 created_at timestamptz not null default now(),check(owner<>inviter)
);
create index referrals_by_inviter on public.referrals(inviter);
create table public.awards(
 owner uuid references public.profiles on delete cascade,lesson uuid references public.lessons,
 xp int not null check(xp in (10,25)),earned_at timestamptz not null default now(),primary key(owner,lesson)
);
create index award_history on public.awards(owner,earned_at desc);
create index awards_lesson on public.awards(lesson);
create table public.study_groups(
 id uuid primary key default gen_random_uuid(),course uuid not null references public.courses,
 founder uuid not null default auth.uid() references public.profiles, title text not null check(length(trim(title)) between 3 and 80),
 unique(course,title)
);
create index group_founder on public.study_groups(founder);
create table public.group_members(
 circle uuid references public.study_groups on delete cascade,member uuid default auth.uid() references public.profiles on delete cascade,
 primary key(circle,member)
);
create index groups_by_member on public.group_members(member);
create table public.group_posts(
 id uuid primary key default gen_random_uuid(),circle uuid not null references public.study_groups on delete cascade,
 author uuid not null default auth.uid() references public.profiles,
 body text not null check(length(trim(body)) between 1 and 4000),created_at timestamptz not null default now()
);
create index group_history on public.group_posts(circle,created_at desc);
create index group_author on public.group_posts(author);
do $$ declare t text; begin
 foreach t in array array['preferences','reminders','thread_settings','invitations','referrals','awards','study_groups','group_members','group_posts'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy active_account on public.%I as restrictive for all to authenticated using(skillbox_private.active()) with check(skillbox_private.active())',t);
 if t not in ('study_groups','group_members','group_posts') then
 execute format('create policy personal on public.%I for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid())',t);
 end if;
 end loop;
end $$;
grant insert(owner,ranked,messages,learning,classes,push,timezone,quiet_start,quiet_end),update(owner,ranked,messages,learning,classes,push,timezone,quiet_start,quiet_end) on public.preferences to authenticated;
grant insert(title,due_at),delete on public.reminders to authenticated;
grant insert(owner,thread,muted,blocked),update(owner,thread,muted,blocked) on public.thread_settings to authenticated;
grant insert(owner) on public.invitations to authenticated;

create policy course_groups on public.study_groups for select using(skillbox_private.member(course));
create policy found_group on public.study_groups for insert with check(founder=auth.uid() and skillbox_private.member(course));
grant insert(course,title) on public.study_groups to authenticated;
create policy group_self on public.group_members for all using(member=auth.uid()) with check(member=auth.uid() and exists(select from public.study_groups where id=circle));
grant insert(circle),delete on public.group_members to authenticated;
create policy group_history on public.group_posts for select using(exists(select from public.group_members m join public.study_groups g on g.id=m.circle where m.circle=group_posts.circle and m.member=auth.uid()));
create policy group_write on public.group_posts for insert with check(author=auth.uid() and exists(select from public.group_members m join public.study_groups g on g.id=m.circle where m.circle=group_posts.circle and m.member=auth.uid()));
grant insert(id,circle,body) on public.group_posts to authenticated;
create function skillbox_private.join_founder() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.group_members values(new.id,new.founder);return new; end $$;
create trigger join_founder after insert on public.study_groups for each row execute function skillbox_private.join_founder();
alter publication supabase_realtime add table public.group_posts;

create function public.redeem_invite(invite uuid) returns void language plpgsql security definer set search_path='' as $$
declare inviter_id uuid;
begin
 if not skillbox_private.active() then raise exception 'Sign in required'; end if;
 select i.owner into inviter_id from public.invitations i join public.profiles p on p.id=i.owner where i.code=invite and not p.suspended and i.owner<>auth.uid();
 if not found then raise exception 'Invalid invitation'; end if;
 insert into public.referrals(owner,inviter) values(auth.uid(),inviter_id);
 update public.invitations set redemptions=redemptions+1 where owner=inviter_id;
end $$;

create function skillbox_private.credit_completion() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.completed then
 insert into public.awards(owner,lesson,xp) select new.student,new.lesson,case when kind in ('quiz','assignment') then 25 else 10 end from public.lessons where id=new.lesson on conflict do nothing;
 end if;
 return new;
end $$;
create trigger credit_completion after insert or update of completed on public.progress for each row execute function skillbox_private.credit_completion();
insert into public.awards(owner,lesson,xp,earned_at) select p.student,p.lesson,case when l.kind in ('quiz','assignment') then 25 else 10 end,p.updated_at from public.progress p join public.lessons l on l.id=p.lesson where p.completed on conflict do nothing;
create function public.standings() returns table(handle text,points bigint) language sql security definer stable set search_path='' as $$
 select p.username,sum(a.xp) from public.profiles p join public.preferences r on r.owner=p.id join public.awards a on a.owner=p.id
 where skillbox_private.active() and r.ranked and not p.suspended and p.username is not null
 group by p.username order by sum(a.xp) desc,p.username limit 100
$$;

create function skillbox_private.message_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.thread_settings where thread=new.thread and blocked) then raise exception 'Conversation blocked'; end if;
 return new;
end $$;
create trigger check_blocks before insert on public.messages for each row execute function skillbox_private.message_access();
create function skillbox_private.validate_preferences() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select from pg_catalog.pg_timezone_names where name=new.timezone) then raise exception 'Invalid timezone'; end if;
 return new;
end $$;
create trigger validate_timezone before insert or update on public.preferences for each row execute function skillbox_private.validate_preferences();
create function public.collect_reminders() returns void language plpgsql security definer set search_path='' as $$
begin
 if not skillbox_private.active() then raise exception 'Sign in required';end if;
 with due as (update public.reminders set delivered=true where owner=auth.uid() and not delivered and due_at<=now() returning owner,title)
 insert into public.notifications(recipient,body) select owner,title from due;
end $$;

-- Tighten file access to referenced lesson objects, except for their uploader.
alter policy read_lessons on storage.objects using(bucket_id='lessons' and (
 exists(select from public.courses c where c.id::text=split_part(storage.objects.name,'/',1) and skillbox_private.owns(c.id))
 or exists(select from public.lessons l where l.media=storage.objects.name and l.kind in ('video','document') and skillbox_private.enrolled(l.course))));
create index lesson_paths on public.lessons(media) where media is not null;
alter table public.profiles add constraint avatar_owned check(avatar is null or split_part(avatar,'/',1)=id::text) not valid;
create policy visible_avatar on storage.objects for select to authenticated using(bucket_id='avatars' and skillbox_private.active() and exists(
 select from public.person((case when split_part(storage.objects.name,'/',1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then split_part(storage.objects.name,'/',1)::uuid end)) p where p.avatar=storage.objects.name));
revoke update(course) on public.reviews from authenticated;
revoke execute on function public.redeem_invite(uuid),public.standings(),public.collect_reminders() from public,anon;
grant execute on function public.redeem_invite(uuid),public.standings(),public.collect_reminders() to authenticated;
revoke execute on function skillbox_private.join_founder(),skillbox_private.credit_completion(),skillbox_private.message_access(),skillbox_private.validate_preferences() from public,anon,authenticated;
alter table public.study_items drop constraint study_items_kind_check;
alter table public.study_items add constraint study_items_kind_check check(kind in ('flashcard','code','mind-map','goal','design','simulation','practice'));
create function skillbox_private.filter_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.thread is not null and exists(select from public.thread_settings where owner=new.recipient and thread=new.thread and (blocked or muted)) then return null; end if;
 if exists(select from public.preferences where owner=new.recipient and ((new.thread is not null and not messages) or (new.thread is null and new.course is not null and not learning))) then return null; end if;
 return new;
end $$;
create trigger filter_notice before insert on public.notifications for each row execute function skillbox_private.filter_notice();
create table public.platform_settings(singleton boolean primary key default true check(singleton), publishing boolean not null default true);
insert into public.platform_settings default values;
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from public,anon,authenticated;
grant select on public.platform_settings to authenticated;
create policy read_settings on public.platform_settings for select using(skillbox_private.active());
create function public.set_publishing(enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not skillbox_private.active('admin') then raise exception 'Administrator required';end if;
 update public.platform_settings set publishing=enabled where singleton;
 insert into public.audit_log(actor,subject,action,reason) values(auth.uid(),auth.uid(),'publishing',enabled::text);
end $$;
revoke execute on function public.set_publishing(boolean) from public,anon;
grant execute on function public.set_publishing(boolean) to authenticated;
create function skillbox_private.check_publish() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and not exists(select from public.platform_settings where publishing) then raise exception 'Publishing paused';end if;
 return new;
end $$;
create trigger check_publish before update of status on public.courses for each row execute function skillbox_private.check_publish();
revoke execute on function skillbox_private.check_publish(),skillbox_private.filter_notice() from public,anon,authenticated;
alter table public.lessons add column downloadable boolean not null default false;
create function public.allow_download(lid uuid,enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.lessons set downloadable=enabled where id=lid and kind='video' and skillbox_private.owns(course);
 if not found then raise exception 'Instructor video required'; end if;
end $$;
revoke execute on function public.allow_download(uuid,boolean) from public,anon;
grant execute on function public.allow_download(uuid,boolean) to authenticated;
create function skillbox_private.class_update() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.cancelled is distinct from old.cancelled or new.scheduled_at is distinct from old.scheduled_at then
 insert into public.notifications(recipient,course,body)
 select r.student,new.course,case when new.cancelled then 'Class cancelled · ' else 'Schedule updated · ' end||new.title
 from public.reservations r left join public.preferences p on p.owner=r.student
 where r.session_id=new.id and coalesce(p.classes,true);
 end if;
 return new;
end $$;
revoke execute on function skillbox_private.class_update() from public,anon,authenticated;
create trigger update_reservations after update on public.live_sessions for each row execute function skillbox_private.class_update();
alter publication supabase_realtime add table public.lessons;
