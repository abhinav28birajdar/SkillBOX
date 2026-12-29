-- All app policies and private membership predicates use active().
create or replace function skillbox_private.active(required_role text default null) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and not suspended and (required_role is null or role=required_role))
 and (
   (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'aal')='aal2'
   or not exists(select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified')
 )
$$;
-- Return dates and a current-device marker only. Never return refresh tokens or session ids.
create function skillbox_rpc.my_sessions() returns text language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'current',s.id::text=(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'session_id'),
   'started',s.created_at,'last_seen',s.updated_at
 ) order by s.created_at desc),'[]'::jsonb)::text
 from auth.sessions s where s.user_id=auth.uid() and skillbox_private.active()
 and (s.not_after is null or s.not_after>now())
$$;
create function public.my_sessions() returns text language sql stable security invoker set search_path='' as $$ select skillbox_rpc.my_sessions() $$;
revoke execute on function public.my_sessions(),skillbox_rpc.my_sessions() from public,anon;
grant execute on function public.my_sessions(),skillbox_rpc.my_sessions() to authenticated;
