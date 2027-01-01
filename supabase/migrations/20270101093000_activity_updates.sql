-- Refresh hints only. Clients must read the actual content again under its own policies.
-- A random primary key keeps identity out of the Realtime DELETE payload on erasure.
create table public.activity_updates (
  id uuid primary key default gen_random_uuid(),
  owner uuid references public.profiles(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  unique nulls not distinct (owner)
);
alter table public.activity_updates enable row level security;
revoke all on public.activity_updates from public, anon, authenticated;
grant select on public.activity_updates to authenticated;
create policy read_activity on public.activity_updates for select to authenticated
  using ((select skillbox_private.active()) and (owner is null or owner = (select auth.uid())));

create function skillbox_private.signal_activity() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  coach uuid;
  learner uuid;
  course_id uuid;
  shared boolean := false;
begin
  if tg_table_name = 'courses' then
    shared := (tg_op <> 'DELETE' and new.status = 'published')
           or (tg_op <> 'INSERT' and old.status = 'published');
  elsif tg_table_name = 'venues' then
    shared := (tg_op <> 'DELETE' and new.listed)
           or (tg_op <> 'INSERT' and old.listed);
  else
    learner := new.student;
    if tg_table_name = 'enrollments' then
      course_id := new.course;
    else
      select l.course into course_id from public.lessons l where l.id = new.lesson;
    end if;
    select c.teacher into coach from public.courses c where c.id = course_id;
  end if;

  -- Update each audience once in a consistent order, even for a coach's own enrollment.
  insert into public.activity_updates(owner)
    select distinct target from unnest(array[learner, coach]) as targets(target)
    where target is not null or shared
    order by target
    on conflict (owner) do update set revision = excluded.revision;
  return null;
end;
$$;
revoke all on function skillbox_private.signal_activity() from public, anon, authenticated;
create trigger signal_course after insert or update or delete on public.courses
  for each row execute function skillbox_private.signal_activity();
create trigger signal_venue after insert or update or delete on public.venues
  for each row execute function skillbox_private.signal_activity();
create trigger signal_enrollment after insert on public.enrollments
  for each row execute function skillbox_private.signal_activity();
create trigger signal_progress after insert or update on public.progress
  for each row execute function skillbox_private.signal_activity();
create trigger signal_submission after insert or update on public.submissions
  for each row execute function skillbox_private.signal_activity();
alter publication supabase_realtime add table public.activity_updates;
