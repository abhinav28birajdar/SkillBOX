-- Publishing is restricted to the approved owner of an open course.
create table public.announcements (
 id uuid primary key default gen_random_uuid(),
 course uuid not null references public.courses on delete cascade,
 author uuid not null default auth.uid() references public.profiles,
 body text not null check (length(trim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index announcements_for_course on public.announcements(course,created_at desc);
create index announcements_by_teacher on public.announcements(author,created_at desc);
alter table public.announcements enable row level security;
revoke all on public.announcements from public,anon,authenticated;
grant select,insert(id,course,body) on public.announcements to authenticated;
create policy class_only on public.announcements for select to authenticated
 using(skillbox_private.active() and skillbox_private.member(course));
create policy instructor_posts on public.announcements for insert to authenticated
 with check(author=auth.uid() and skillbox_private.owns(course)
 and exists(select 1 from public.courses where id=course and status='published'));
alter table public.notifications add column announcement uuid references public.announcements on delete cascade;
create unique index one_announcement_notice on public.notifications(announcement,recipient) where announcement is not null;
create function skillbox_private.notify_class() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.courses where id=new.course and teacher=new.author and status='published' for update;
 if not found then raise exception 'Published course required'; end if;
 if (select count(*) from public.announcements where course=new.course and created_at>now()-interval '1 hour')>5
 then raise exception 'Limit of five announcements per course per hour'; end if;
 insert into public.notifications(recipient,body,course,announcement)
 select e.student,'New course announcement',new.course,new.id from public.enrollments e
 join public.profiles p on e.student=p.id where e.course=new.course and not p.suspended;
 return new;
end $$;
revoke execute on function skillbox_private.notify_class() from public,anon,authenticated;
create trigger announce after insert on public.announcements for each row execute function skillbox_private.notify_class();
alter publication supabase_realtime add table public.announcements;

-- An explicit parent is always an accessible top-level post in the same group.
alter table public.group_posts add column parent uuid references public.group_posts(id) on delete set null;
create index replies_by_parent on public.group_posts(parent,created_at);
grant insert(parent) on public.group_posts to authenticated;
create function skillbox_private.check_reply() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.parent is not null and not exists(select 1 from public.group_posts p
   where p.id=new.parent and p.circle=new.circle and p.parent is null and not p.removed)
 then raise exception 'Original post unavailable';end if;
 return new;
end $$;
revoke execute on function skillbox_private.check_reply() from public,anon,authenticated;
create trigger check_reply before insert on public.group_posts for each row execute function skillbox_private.check_reply();

-- Private members get a group-specific alias. No email, account ID or hidden name.
create function skillbox_rpc.group_directory(gid uuid) returns text language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('name',case when m.member=auth.uid() then 'You'
   when p.visible and p.username is not null then '@'||p.username
   else 'Member '||left(md5(gid::text||m.member::text),8) end,
   'founder',g.founder=m.member) order by m.member),'[]'::jsonb)::text
 from public.study_groups g join public.group_members m on m.circle=g.id join public.profiles p on p.id=m.member
 where g.id=gid and not p.suspended and skillbox_private.active() and skillbox_private.member(g.course)
 and exists(select 1 from public.group_members mine where mine.circle=gid and mine.member=auth.uid())
$$;
create function public.group_directory(gid uuid) returns text language sql stable security invoker set search_path='' as $$
 select skillbox_rpc.group_directory($1)
$$;
revoke execute on function public.group_directory(uuid),skillbox_rpc.group_directory(uuid) from public,anon;
grant execute on function public.group_directory(uuid),skillbox_rpc.group_directory(uuid) to authenticated;

-- Course preview never includes media paths, private text or assessment data.
create function skillbox_rpc.syllabus(cid uuid) returns text language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('module',l.module,'title',l.title,'kind',l.kind,'position',l.position)
 order by l.position),'[]'::jsonb)::text from public.lessons l join public.courses c on c.id=l.course
 where c.status='published' and l.course=cid and skillbox_private.active()
$$;
create function public.syllabus(cid uuid) returns text language sql stable security invoker set search_path='' as $$
 select skillbox_rpc.syllabus($1)
$$;
revoke execute on function public.syllabus(uuid),skillbox_rpc.syllabus(uuid) from public,anon;
grant execute on function public.syllabus(uuid),skillbox_rpc.syllabus(uuid) to authenticated;
