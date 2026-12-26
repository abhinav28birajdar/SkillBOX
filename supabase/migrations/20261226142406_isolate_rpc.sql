-- Only SECURITY INVOKER wrappers belong in the exposed API.
-- Keep this schema out of the PostgREST exposed schema list.
create schema skillbox_rpc;
revoke all on schema skillbox_rpc from public, anon, authenticated;
grant usage on schema skillbox_rpc to authenticated, anon;

-- Database event triggers do not need to be executable via the Data API.
do $$
begin
 if to_regprocedure('public.rls_auto_enable()') is not null then
  revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
 end if;
end $$;

-- The answer key is only used by the grading functions. Deny client access
-- even if SELECT is accidentally granted in a later migration.
create policy answers_deny on skillbox_private.answers as restrictive
 for all to anon,authenticated using(false) with check(false);

do $$
declare
 api record;
 call_args text;
 api_role text;
 moved int := 0;
begin
 for api in
 select p.proname, p.pronargs, p.proretset, p.provolatile,
        pg_get_function_arguments(p.oid) as declaration,
        pg_get_function_result(p.oid) as result,
        oidvectortypes(p.proargtypes) as signature
 from pg_catalog.pg_proc p
 where p.pronamespace='public'::regnamespace and p.prosecdef and p.prokind='f'
 and p.proname in ('add_lesson','allow_download','answer_quiz','checkpoint','collect_reminders',
 'contact_teacher','enroll','grade','handle_ticket','mark_read','moderate','person','post_message',
 'publish_course','redeem_invite','reserve','send_message','set_publishing','standings','submit_work','verify_certificate')
 loop
  moved:=moved+1;
  select coalesce(string_agg('$'||i::text,', ' order by i),'') into call_args from generate_series(1,api.pronargs) i;
  execute format('alter function public.%I(%s) set schema skillbox_rpc',api.proname,api.signature);
  execute format('create function public.%I(%s) returns %s language sql %s security invoker set search_path = %L as %L',
    api.proname,api.declaration,api.result,case when api.provolatile='s' then 'stable' else 'volatile' end,'',
    format('select %sskillbox_rpc.%I(%s)',case when api.proretset then '* from ' else '' end,api.proname,call_args));
  api_role:=case when api.proname='verify_certificate' then 'authenticated, anon' else 'authenticated' end;
  execute format('revoke execute on function public.%I(%s),skillbox_rpc.%I(%s) from public,anon,authenticated',
      api.proname,api.signature,api.proname,api.signature);
  execute format('grant execute on function public.%I(%s),skillbox_rpc.%I(%s) to %s',
      api.proname,api.signature,api.proname,api.signature,api_role);
 end loop;
 if moved<>21 then raise exception 'Unexpected SkillBOX RPC count %',moved;end if;
end $$;
notify pgrst, 'reload schema';
