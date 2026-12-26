-- Clean installation. Stop on an unreconciled legacy installation.
do $$ begin
 if to_regclass('public.user_profiles') is not null or to_regclass('public.courses') is not null then
   raise exception 'Legacy schema detected. Reconcile identities and course ownership before cutover.';
 end if;
end $$;
create schema skillbox_private;
revoke all on schema skillbox_private from public, anon, authenticated;
grant usage on schema skillbox_private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 name text not null default '' check(length(name)<=100),
 username text unique check(username ~ '^[a-z0-9_]{3,32}$'),
 bio text not null default '' check(length(bio)<=1200),
 skills text not null default '', interests text not null default '', goals text not null default '',
 level text not null default 'Beginner', visible boolean not null default false, avatar text,
 role text not null default 'student' check(role in ('student','teacher','admin')),
 suspended boolean not null default false
);
create function skillbox_private.signup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,name) values(new.id,left(coalesce(new.raw_user_meta_data->>'name',''),100));
 return new;
end $$;
create trigger create_skillbox_profile after insert on auth.users for each row execute function skillbox_private.signup();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

create function skillbox_private.active(required_role text default null) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid() and not suspended and (required_role is null or role=required_role))
$$;
create function public.person(person_id uuid) returns table(id uuid,name text,username text,bio text,skills text,avatar text)
 language sql stable security definer set search_path='' as $$
 select id,name,username,bio,skills,avatar from public.profiles where id=person_id and visible and not suspended and skillbox_private.active()
$$;
create table public.applications (
 student uuid primary key default auth.uid() references public.profiles on delete cascade, statement text not null check(length(trim(statement)) between 10 and 2000),
 status text not null default 'pending' check(status in ('pending','approved','rejected')), reason text
);
create table public.audit_log (
 id bigint generated always as identity primary key, actor uuid not null, subject uuid not null,
 action text not null, reason text not null check(length(trim(reason)) between 3 and 500), created_at timestamptz not null default now()
);
create function public.moderate(subject_id uuid, decision text, explanation text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not skillbox_private.active('admin') or subject_id=auth.uid() then raise exception 'Administrator required'; end if;
 if decision in ('approved','rejected') then
  update public.applications set status=decision,reason=explanation where student=subject_id and status='pending';
  if not found then raise exception 'Application unavailable'; end if;
  if decision='approved' then update public.profiles set role='teacher' where id=subject_id and role='student' and not suspended;
   if not found then raise exception 'Ineligible applicant'; end if;
  end if;
 elsif decision in ('suspend','restore') then
  update public.profiles set suspended=(decision='suspend') where id=subject_id and role<>'admin';
  if not found then raise exception 'Invalid subject'; end if;
 else raise exception 'Invalid action'; end if;
 insert into public.audit_log(actor,subject,action,reason) values(auth.uid(),subject_id,decision,explanation);
end $$;

create table public.courses(
 id uuid primary key default gen_random_uuid(), teacher uuid not null default auth.uid() references public.profiles,
 title text not null check(length(trim(title)) between 3 and 160), description text not null default '',
 category text not null default '', difficulty text not null default 'Beginner', language text not null default 'English',
 outcomes text not null default '', price integer not null default 0 check(price=0), currency text not null default 'INR',
 step integer not null default 1 check(step between 1 and 5),
 status text not null default 'draft' check(status in ('draft','published','archived')), created_at timestamptz not null default now()
);
create index catalog on public.courses(status,created_at desc,id);
create index teaching on public.courses(teacher);
create table public.lessons(
 id uuid primary key default gen_random_uuid(), course uuid not null references public.courses on delete cascade,
 module text not null check(trim(module)<>''), title text not null check(trim(title)<>''),
 position integer not null check(position>0), unique(course,position),
 kind text not null check(kind in ('article','video','document','quiz','assignment')),
 body text not null check(trim(body)<>''), media text, choices text[], deadline timestamptz,
 check(kind not in ('video','document') or (media is not null and media like course::text||'/%')),
 check(kind<>'quiz' or coalesce(cardinality(choices),0) between 2 and 8)
);
create table public.enrollments(
 course uuid references public.courses, student uuid default auth.uid() references public.profiles on delete cascade,
 created_at timestamptz not null default now(), primary key(course,student)
);
create index my_enrollments on public.enrollments(student,created_at);
create function skillbox_private.owns(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select skillbox_private.active('teacher') and exists(select from public.courses where id=cid and teacher=auth.uid())
$$;
create function skillbox_private.enrolled(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select skillbox_private.active() and exists(select from public.enrollments e join public.courses c on c.id=e.course
 where e.course=cid and e.student=auth.uid() and c.status='published')
$$;
create function skillbox_private.member(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select skillbox_private.enrolled(cid) or skillbox_private.owns(cid)
$$;
create function public.enroll(cid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.courses where id=cid and teacher<>auth.uid() and status='published' and price=0 for share;
 if not found or not skillbox_private.active() then raise exception 'Enrollment unavailable'; end if;
 insert into public.enrollments(course) values(cid) on conflict do nothing;
end $$;
create table public.progress(
 student uuid references public.profiles on delete cascade, lesson uuid references public.lessons,
 seconds integer not null check(seconds between 0 and 86400), completed boolean not null default false,
 revision bigint not null default 1, updated_at timestamptz not null default now(), primary key(student,lesson)
);
create index progress_lesson on public.progress(lesson);
create table public.notes(
 id uuid primary key default gen_random_uuid(), student uuid not null default auth.uid() references public.profiles on delete cascade,
 lesson uuid not null references public.lessons, seconds integer not null check(seconds>=0), body text not null check(trim(body)<>''),
 created_at timestamptz not null default now()
);
create index notes_by_lesson on public.notes(lesson,student);
create table public.wishlist(student uuid default auth.uid() references public.profiles on delete cascade, course uuid references public.courses, primary key(student,course));
create table public.reviews(
 student uuid default auth.uid() references public.profiles on delete cascade, course uuid references public.courses,
 rating integer not null check(rating between 1 and 5), body text not null, primary key(course,student)
);
create table public.tickets(
 id uuid primary key default gen_random_uuid(), author uuid not null default auth.uid() references public.profiles on delete cascade,
 category text not null check(category in ('support','report','feedback')), body text not null check(length(trim(body)) between 3 and 2000),
 status text not null default 'open', created_at timestamptz not null default now()
);
create index ticket_author on public.tickets(author,created_at);
do $$ declare t text; begin
 foreach t in array array['profiles','applications','audit_log','courses','lessons','enrollments','progress','notes','wishlist','reviews','tickets'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated, public',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy active_account on public.%I as restrictive for all to authenticated using (skillbox_private.active())',t);
 end loop;
end $$;
create policy self on public.profiles for select using(id=auth.uid() or skillbox_private.active('admin'));
create policy edit on public.profiles for update using(id=auth.uid());
grant update(name,username,bio,skills,interests,goals,level,visible,avatar) on public.profiles to authenticated;
create policy application on public.applications for select using(student=auth.uid() or skillbox_private.active('admin'));
create policy apply on public.applications for insert with check(student=auth.uid() and skillbox_private.active('student'));
grant insert(statement) on public.applications to authenticated;
create policy audit on public.audit_log for select using(skillbox_private.active('admin'));
create policy catalog on public.courses for select using(status='published' or teacher=auth.uid());
create policy create_course on public.courses for insert with check(teacher=auth.uid() and skillbox_private.active('teacher'));
create policy edit_course on public.courses for update using(skillbox_private.owns(id) and status='draft');
grant insert(title,description,category,difficulty,language,outcomes,step),update(title,description,category,difficulty,language,outcomes,step) on public.courses to authenticated;
create policy content on public.lessons for select using(skillbox_private.member(course));
create policy roster on public.enrollments for select using(student=auth.uid() or skillbox_private.owns(course));
create policy history on public.progress for select using(student=auth.uid() or exists(select from public.lessons where id=lesson and skillbox_private.owns(course)));
create policy notebook on public.notes for all using(student=auth.uid() and exists(select from public.lessons where id=lesson));
create policy favorites on public.wishlist for all using(student=auth.uid() and exists(select from public.courses where id=course));
grant insert(lesson,seconds,body),delete on public.notes to authenticated;
grant insert(course),delete on public.wishlist to authenticated;
create policy read_reviews on public.reviews for select using(exists(select from public.courses where id=course));
create policy own_review on public.reviews for all using(student=auth.uid() and skillbox_private.enrolled(course));
grant insert(course,rating,body),update(rating,body,course) on public.reviews to authenticated;
create policy help on public.tickets for select using(author=auth.uid() or skillbox_private.active('admin'));
create policy ask on public.tickets for insert with check(author=auth.uid());
grant insert(category,body) on public.tickets to authenticated;
revoke execute on function public.person(uuid),public.moderate(uuid,text,text),public.enroll(uuid) from public,anon;
grant execute on function public.person(uuid),public.moderate(uuid,text,text),public.enroll(uuid) to authenticated;
