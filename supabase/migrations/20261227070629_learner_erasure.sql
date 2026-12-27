-- Only the deletion worker can stage a deletion. Shared ownership and legal
-- holds require operator review. No client may set or clear this flag.
alter table public.profiles add column erasure_pending boolean not null default false,
 add constraint frozen_erasure check(not erasure_pending or (suspended and role='student'));
alter table public.posts alter column author drop not null;
alter table public.threads alter column student drop not null;
create function skillbox_rpc.prepare_erasure(subject_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare manifest text;
begin
 perform from public.profiles where id=subject_id and role='student' and (not suspended or erasure_pending) for update;
 if not found or exists(select from public.courses where teacher=subject_id)
 or exists(select from public.study_groups where founder=subject_id)
 or exists(select from public.content_reports r join public.tickets t on t.id=r.ticket
 left join public.posts p on p.id=r.target and r.source='forum'
 left join public.group_posts g on g.id=r.target and r.source='group'
 where t.status='open' and (p.author=subject_id or g.author=subject_id or r.reporter=subject_id))
 then raise exception 'Manual review required';end if;
 update public.profiles set suspended=true,erasure_pending=true,visible=false where id=subject_id;
 select coalesce(jsonb_agg(jsonb_build_object('bucket',o.bucket_id,'path',o.name)),'[]'::jsonb)::text into manifest
 from (select bucket_id,name from storage.objects where bucket_id in ('avatars','attachments') and split_part(name,'/',1)=subject_id::text order by bucket_id,name limit 100) o;
 return manifest;
end $$;
create function public.prepare_erasure(subject_id uuid) returns text language sql security invoker set search_path='' as $$select skillbox_rpc.prepare_erasure($1)$$;
revoke execute on function public.prepare_erasure(uuid),skillbox_rpc.prepare_erasure(uuid) from public,anon,authenticated;
grant usage on schema skillbox_rpc to service_role;
grant execute on function public.prepare_erasure(uuid),skillbox_rpc.prepare_erasure(uuid) to service_role;

-- Cleanup runs in the Auth deletion transaction. Files must have already
-- been removed through the Storage API. Preserve other members' replies.
create function skillbox_private.erase_learner() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not old.erasure_pending then return old;end if;
 if exists(select from storage.objects where bucket_id in ('avatars','attachments') and split_part(name,'/',1)=old.id::text)
 then raise exception 'Remove owned files first';end if;
 if exists(select from public.study_groups where founder=old.id) or exists(select from public.courses where teacher=old.id)
 then raise exception 'Shared ownership requires review';end if;
 update public.content_reports set snapshot='Deleted by author' where
  (source='forum' and target in (select id from public.posts where author=old.id))
  or (source='group' and target in (select id from public.group_posts where author=old.id));
 update public.posts set author=null,body='Deleted by author',removed=true,client_id=gen_random_uuid() where author=old.id;
 delete from public.group_posts where author=old.id;
 delete from public.messages where sender=old.id;
 delete from public.thread_participants where member=old.id;
 update public.threads set student=null where student=old.id;
 delete from public.notifications where recipient=old.id;
 delete from public.reservations where student=old.id;
 delete from public.submissions where student=old.id;
 delete from public.certificates where student=old.id;
 delete from public.attempts where student=old.id;
 return old;
end $$;
revoke execute on function skillbox_private.erase_learner() from public,anon,authenticated;
create trigger erase_learner before delete on public.profiles for each row execute function skillbox_private.erase_learner();
create or replace function skillbox_private.message_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.threads where id=new.thread and student is null) or exists(select from public.thread_settings where thread=new.thread and blocked) then raise exception 'Conversation blocked';end if;
 return new;
end $$;
notify pgrst,'reload schema';
