-- Only approved instructors may opt in to publishing a business venue.
-- Account intent in Auth metadata never grants a role.
create table public.venues (
  owner uuid primary key default auth.uid() references public.profiles on delete cascade,
  name text not null check (length(trim(name)) between 2 and 100),
  locality text not null check (length(trim(locality)) between 2 and 140),
  lat_e4 integer not null check(lat_e4 between -850000 and 850000),
  lon_e4 integer not null check(lon_e4 between -1800000 and 1800000),
  listed boolean not null default false
);
create index venues_by_city on public.venues(locality,owner) where listed;
create function skillbox_private.can_find_member(member_id uuid, instructor boolean)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (select 1 from public.profiles p where p.id=member_id and not p.suspended
  and case when instructor then p.role='teacher' else p.visible end)
$$;
revoke all on function skillbox_private.can_find_member(uuid,boolean) from public,anon;
grant execute on function skillbox_private.can_find_member(uuid,boolean) to authenticated;
create table public.connections (
  follower uuid default auth.uid() references public.profiles on delete cascade,
  member uuid references public.profiles on delete cascade,
  joined_at timestamptz not null default now(), primary key(follower,member),check(follower<>member)
);
create index connections_by_member on public.connections(member,joined_at desc);
create table public.recent_courses (
  student uuid default auth.uid() references public.profiles on delete cascade,
  course uuid references public.courses on delete cascade,
  viewed timestamptz not null default now(), primary key(student,course)
);
create index recent_courses_by_time on public.recent_courses(student,viewed desc);
do $$ declare t text;begin
 foreach t in array array['venues','connections','recent_courses'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,delete on public.%I to authenticated',t);
 execute format('create policy signed_in on public.%I as restrictive for all to authenticated using(skillbox_private.active()) with check(skillbox_private.active())',t);
 end loop;
end $$;
grant insert(owner,name,locality,lat_e4,lon_e4,listed),update(owner,name,locality,lat_e4,lon_e4,listed) on public.venues to authenticated;
create policy directory on public.venues for select to authenticated using(listed and skillbox_private.can_find_member(owner,true));
create policy manage on public.venues for all to authenticated using(owner=auth.uid() and skillbox_private.active('teacher')) with check(owner=auth.uid() and skillbox_private.active('teacher'));
grant insert(member) on public.connections to authenticated;
create policy participants on public.connections for select to authenticated using(auth.uid() in(follower,member));
create policy follow on public.connections for insert to authenticated with check(follower=auth.uid() and skillbox_private.can_find_member(member,false));
create policy unfollow on public.connections for delete to authenticated using(auth.uid() in(follower,member));
grant insert(student,course,viewed),update(student,course,viewed) on public.recent_courses to authenticated;
create policy history on public.recent_courses for all to authenticated using(student=auth.uid()) with check(student=auth.uid() and exists(select 1 from public.courses c where c.id=course and c.status in('published','archived')));
alter table public.preferences add column daily_minutes int not null default 20 check(daily_minutes between 5 and 240),
 add column preferred_language text not null default '' check(length(preferred_language)<=48);
grant insert(daily_minutes,preferred_language),update(daily_minutes,preferred_language) on public.preferences to authenticated;
