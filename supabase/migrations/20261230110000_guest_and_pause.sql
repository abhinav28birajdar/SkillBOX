-- Fixed projection only. Guests cannot query the course, teacher or lesson tables.
create function skillbox_rpc.browse_courses(term text, page_number int) returns text
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb)::text from (
  select c.id,c.title,left(c.description,500) as summary,left(c.category,80) as category,
         left(c.language,48) as language,left(c.difficulty,48) as difficulty
  from public.courses c join public.profiles p on c.teacher=p.id
  where c.status='published' and p.role='teacher' and not p.suspended and c.price=0
   and length(term)<=80 and page_number between 0 and 9999
   and (term='' or strpos(lower(c.title||' '||c.category||' '||c.language),lower(term))>0)
  order by c.created_at desc,c.id limit 13 offset 12*greatest(0,least(page_number,9999))
 ) x
$$;
create function public.browse_courses(term text,page_number int) returns text language sql stable security invoker set search_path='' as $$
 select skillbox_rpc.browse_courses($1,$2)
$$;
alter table public.platform_settings add column maintenance boolean not null default false,
 add column minimum_version text not null default '0.0.0' check(minimum_version ~ '^[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}$');
create function skillbox_rpc.service_status() returns text language sql stable security definer set search_path='' as $$
 select jsonb_build_object('maintenance',maintenance,'minimum',minimum_version)::text from public.platform_settings where singleton
$$;
create function public.service_status() returns text language sql stable security invoker set search_path='' as $$ select skillbox_rpc.service_status() $$;
revoke execute on function public.browse_courses(text,int),skillbox_rpc.browse_courses(text,int),public.service_status(),skillbox_rpc.service_status() from public;
grant execute on function public.browse_courses(text,int),skillbox_rpc.browse_courses(text,int),public.service_status(),skillbox_rpc.service_status() to anon,authenticated;

-- A voluntary pause never changes an administrative suspension or erasure request.
-- Retain the timestamp after resume so that pre-pause sessions stay excluded.
alter table public.profiles add column paused boolean not null default false,
 add column last_pause timestamptz,
 add constraint learner_pause check(not paused or (role='student' and last_pause is not null));
create or replace function skillbox_private.active(required_role text default null) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and not p.suspended and not p.paused
  and (required_role is null or role=required_role)
  and (p.last_pause is null or exists(select 1 from auth.sessions s where s.user_id=p.id and s.created_at>p.last_pause
    and s.id::text=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id') and (s.not_after is null or s.not_after>now()))))
 and ((nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'aal')='aal2'
   or not exists(select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified'))
$$;
create function skillbox_rpc.pause_account() returns void language plpgsql security definer set search_path='' as $$
begin
 if not skillbox_private.active('student') then raise exception 'Active learner required'; end if;
 update public.profiles set paused=true,last_pause=clock_timestamp(),visible=false
 where id=auth.uid() and role='student' and not suspended and not paused;
 if not found then raise exception 'Unavailable'; end if;
 update public.preferences set ranked=false,push=false where owner=auth.uid();
 delete from skillbox_private.devices where owner=auth.uid();
end $$;
create function skillbox_rpc.can_resume() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join auth.sessions s on s.user_id=p.id
  where p.id=auth.uid() and p.paused and not p.suspended and p.role='student' and s.created_at>p.last_pause
  and (s.not_after is null or s.not_after>now())
  and s.id::text=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id')
  and ((nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'aal')='aal2'
    or not exists(select 1 from auth.mfa_factors where user_id=p.id and status='verified')))
$$;
create function skillbox_rpc.resume_account() returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.profiles where id=auth.uid() for update;
 if not skillbox_rpc.can_resume() then raise exception 'Fresh sign-in required'; end if;
 update public.profiles set paused=false where id=auth.uid() and paused and not suspended;
end $$;
create function public.pause_account() returns void language sql security invoker set search_path='' as $$ select skillbox_rpc.pause_account() $$;
create function public.can_resume() returns boolean language sql stable security invoker set search_path='' as $$ select skillbox_rpc.can_resume() $$;
create function public.resume_account() returns void language sql security invoker set search_path='' as $$ select skillbox_rpc.resume_account() $$;
revoke execute on function public.pause_account(),public.can_resume(),public.resume_account(),skillbox_rpc.pause_account(),skillbox_rpc.can_resume(),skillbox_rpc.resume_account() from public,anon;
grant execute on function public.pause_account(),public.can_resume(),public.resume_account(),skillbox_rpc.pause_account(),skillbox_rpc.can_resume(),skillbox_rpc.resume_account() to authenticated;
