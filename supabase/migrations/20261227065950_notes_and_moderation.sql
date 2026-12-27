-- Receipts survive deletion so a lost response never resurrects a deleted note.
create table skillbox_private.note_receipts(
 student uuid references public.profiles on delete cascade, nonce uuid, lesson uuid not null,
 note uuid not null, primary key(student,nonce)
);
alter table skillbox_private.note_receipts enable row level security;
revoke all on skillbox_private.note_receipts from public,anon,authenticated;
create function skillbox_rpc.append_note(lid uuid,nonce uuid,elapsed int,content text) returns uuid language plpgsql security definer set search_path='' as $$
declare nid uuid:=gen_random_uuid(); oldid uuid;
begin
 if not exists(select from public.lessons where id=lid and skillbox_private.member(course))
 or elapsed not between 0 and 86400 or length(trim(content)) not between 1 and 4000 then raise exception 'Note unavailable'; end if;
 insert into skillbox_private.note_receipts values(auth.uid(),nonce,lid,nid) on conflict do nothing;
 if not found then
  select note into oldid from skillbox_private.note_receipts r where r.student=auth.uid() and r.nonce=$2 and r.lesson=lid;
  if oldid is null or exists(select from public.notes where id=oldid and (seconds<>elapsed or body<>trim(content))) then raise exception 'Note conflict';end if;
  return oldid;
 end if;
 insert into public.notes(id,student,lesson,seconds,body) values(nid,auth.uid(),lid,elapsed,trim(content));
 return nid;
end $$;
create function public.append_note(lid uuid,nonce uuid,elapsed int,content text) returns uuid language sql security invoker set search_path='' as $$ select skillbox_rpc.append_note($1,$2,$3,$4) $$;
revoke execute on function public.append_note(uuid,uuid,int,text),skillbox_rpc.append_note(uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function public.append_note(uuid,uuid,int,text),skillbox_rpc.append_note(uuid,uuid,int,text) to authenticated;

-- A content report is linked server-side only after membership validation.
create table public.content_reports(
 ticket uuid primary key references public.tickets on delete cascade,
 source text not null check(source in ('forum','group')), target uuid not null,
 reporter uuid not null references public.profiles on delete cascade,
 snapshot text not null, unique(reporter,source,target)
);
create index content_review on public.content_reports(source,target);
alter table public.content_reports enable row level security;
revoke all on public.content_reports from public,anon,authenticated;
grant select on public.content_reports to authenticated;
create policy reviewers on public.content_reports for select to authenticated using(skillbox_private.active('admin'));
alter table public.posts add column removed boolean not null default false;
alter table public.group_posts add column removed boolean not null default false;
create function skillbox_rpc.report_content(area text,item uuid,reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare evidence text; tid uuid;
begin
 if not skillbox_private.active() or reason is null or length(trim(reason)) not between 3 and 1500 then raise exception 'Reason required'; end if;
 if area='forum' then
  select p.body into evidence from public.posts p where p.id=item and not p.removed and skillbox_private.member(p.course) and p.author<>auth.uid() for update;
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
create function public.report_content(area text,item uuid,reason text) returns uuid language sql security invoker set search_path='' as $$ select skillbox_rpc.report_content($1,$2,$3) $$;
revoke execute on function public.report_content(text,uuid,text),skillbox_rpc.report_content(text,uuid,text) from public,anon,authenticated;
grant execute on function public.report_content(text,uuid,text),skillbox_rpc.report_content(text,uuid,text) to authenticated;

create function skillbox_rpc.review_content(report uuid,explanation text) returns void language plpgsql security definer set search_path='' as $$
declare r public.content_reports; writer uuid;
begin
 if not skillbox_private.active('admin') then raise exception 'Administrator required';end if;
 select * into strict r from public.content_reports where ticket=report;
 if r.source='forum' then
  update public.posts set removed=true,body='Removed by moderation' where id=r.target and not removed and body=r.snapshot and author<>auth.uid() returning author into writer;
 else
  update public.group_posts set removed=true,body='Removed by moderation' where id=r.target and not removed and body=r.snapshot and author<>auth.uid() returning author into writer;
 end if;
 if writer is null then raise exception 'Post unavailable'; end if;
 perform skillbox_rpc.handle_ticket(report,'resolved',explanation);
 insert into public.audit_log(actor,subject,action,reason) values(auth.uid(),r.target,'remove_'||r.source,explanation);
 insert into public.notifications(recipient,body) values(writer,'A moderator removed your post. Contact support to appeal.');
end $$;
create function public.review_content(report uuid,explanation text) returns void language sql security invoker set search_path='' as $$ select skillbox_rpc.review_content($1,$2) $$;
revoke execute on function public.review_content(uuid,text),skillbox_rpc.review_content(uuid,text) from public,anon,authenticated;
grant execute on function public.review_content(uuid,text),skillbox_rpc.review_content(uuid,text) to authenticated;

create function skillbox_private.guard_reply() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.parent is not null then
  perform from public.posts where id=new.parent and not removed for share;
  if not found then raise exception 'Discussion closed';end if;
 end if;
 return new;
end $$;
revoke execute on function skillbox_private.guard_reply() from public,anon,authenticated;
create trigger closed_discussion before insert on public.posts for each row execute function skillbox_private.guard_reply();
notify pgrst,'reload schema';
