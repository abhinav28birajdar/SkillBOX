-- Defense in depth if a future grant exposes private tables.
create policy receipt_deny on skillbox_private.note_receipts as restrictive for all to anon,authenticated using(false) with check(false);
create policy runs_deny on skillbox_private.quiz_runs as restrictive for all to anon,authenticated using(false) with check(false);
create policy sets_deny on skillbox_private.quiz_sets as restrictive for all to anon,authenticated using(false) with check(false);

alter table public.messages add column report_id uuid not null default gen_random_uuid() unique,
 add column removed boolean not null default false;
alter table public.content_reports drop constraint content_reports_source_check,
 add constraint content_reports_source_check check(source in ('forum','group','message'));
-- Keep the unique attachment reference reserved but revoke future signed reads.
alter policy attachment_reader on storage.objects using(
 bucket_id='attachments' and skillbox_private.active() and (
 exists(select from public.messages m where m.attachment=storage.objects.name and not m.removed)
 or exists(select from public.submissions s where s.attachment=storage.objects.name)));
create function skillbox_private.redact_message_report() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.content_reports r join public.tickets t on t.id=r.ticket where source='message' and target=old.report_id and t.status='open')
 then raise exception 'Manual review required';end if;
 update public.content_reports set snapshot='Deleted by author' where source='message' and target=old.report_id;
 return old;
end $$;
create trigger redact_message before delete on public.messages for each row execute function skillbox_private.redact_message_report();
revoke execute on function skillbox_private.redact_message_report() from public,anon,authenticated;
create or replace function skillbox_rpc.report_content(area text,item uuid,reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare evidence text; tid uuid;
begin
 if not skillbox_private.active() or reason is null or length(trim(reason)) not between 3 and 1500 then raise exception 'Reason required'; end if;
 if area='forum' then
  select p.body into evidence from public.posts p where p.id=item and not p.removed and skillbox_private.member(p.course) and p.author<>auth.uid() for update;
 elsif area='message' then
  select m.body into evidence from public.messages m join public.threads t on t.id=m.thread
  join public.thread_participants p on p.thread=t.id and p.member=auth.uid()
  where m.report_id=item and m.sender<>auth.uid() and not m.removed and skillbox_private.member(t.course) for update of m;
 elsif area='group' then
  select p.body into evidence from public.group_posts p join public.study_groups g on g.id=p.circle
  join public.group_members m on m.circle=g.id where p.id=item and m.member=auth.uid() and skillbox_private.member(g.course) and not p.removed and p.author<>auth.uid() for update of p;
 end if;
 if evidence is null then raise exception 'Post unavailable';end if;
 select ticket into tid from public.content_reports where reporter=auth.uid() and source=area and target=item;
 if found then return tid;end if;
 insert into public.tickets(author,category,body) values(auth.uid(),'report',trim(reason)) returning id into tid;
 insert into public.content_reports values(tid,area,item,auth.uid(),evidence);
 return tid;
end $$;
create or replace function skillbox_rpc.review_content(report uuid,explanation text) returns void language plpgsql security definer set search_path='' as $$
declare r public.content_reports; writer uuid;
begin
 if not skillbox_private.active('admin') then raise exception 'Administrator required';end if;
 select * into strict r from public.content_reports where ticket=report;
 if r.source='forum' then
  update public.posts set removed=true,body='Removed by moderation' where id=r.target and not removed and body=r.snapshot and author<>auth.uid() returning author into writer;
 elsif r.source='message' then
  update public.messages set removed=true,body='Removed by moderation' where report_id=r.target and not removed and body=r.snapshot and sender<>auth.uid() returning sender into writer;
 else
  update public.group_posts set removed=true,body='Removed by moderation' where id=r.target and not removed and body=r.snapshot and author<>auth.uid() returning author into writer;
 end if;
 if writer is null then raise exception 'Post unavailable'; end if;
 perform skillbox_rpc.handle_ticket(report,'resolved',explanation);
 insert into public.audit_log(actor,subject,action,reason) values(auth.uid(),r.target,'remove_'||r.source,explanation);
 insert into public.notifications(recipient,body) values(writer,'A moderator removed your post. Contact support to appeal.');
end $$;
create or replace function skillbox_rpc.prepare_erasure(subject_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare manifest text;
begin
 perform from public.profiles where id=subject_id and role='student' and (not suspended or erasure_pending) for update;
 if not found or exists(select from public.courses where teacher=subject_id)
 or exists(select from public.study_groups where founder=subject_id)
 or exists(select from public.content_reports r join public.tickets t on t.id=r.ticket
 left join public.posts p on p.id=r.target and r.source='forum'
 left join public.group_posts g on g.id=r.target and r.source='group'
 left join public.messages m on m.report_id=r.target and r.source='message'
 where t.status='open' and (m.sender=subject_id or p.author=subject_id or g.author=subject_id or r.reporter=subject_id))
 then raise exception 'Manual review required';end if;
 update public.profiles set suspended=true,erasure_pending=true,visible=false where id=subject_id;
 select coalesce(jsonb_agg(jsonb_build_object('bucket',o.bucket_id,'path',o.name)),'[]'::jsonb)::text into manifest
 from (select bucket_id,name from storage.objects where bucket_id in ('avatars','attachments') and split_part(name,'/',1)=subject_id::text order by bucket_id,name limit 100) o;
 return manifest;
end $$;

notify pgrst,'reload schema';
