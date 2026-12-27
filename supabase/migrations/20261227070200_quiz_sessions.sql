-- Existing quizzes keep their original grading path. New sets never expose
-- questions before starting or write an answer into the legacy key table.
alter table public.lessons add column question_count int not null default 0 check(question_count between 0 and 30),
 add column time_limit int not null default 0 check(time_limit between 0 and 180);
do $$ declare ck name;begin
 select conname into strict ck from pg_constraint where conrelid='public.lessons'::regclass and contype='c' and pg_get_constraintdef(oid) like '%cardinality(choices)%';
 execute format('alter table public.lessons drop constraint %I',ck);
end $$;
alter table public.lessons add constraint valid_quiz check(
 (question_count=0 and (kind<>'quiz' or coalesce(cardinality(choices),0) between 2 and 8))
 or (question_count>0 and kind='quiz' and choices is null));
alter table public.attempts add column correct_count int,add column expired boolean not null default false;
create table skillbox_private.quiz_sets(
 lesson uuid primary key references public.lessons on delete cascade, questions jsonb not null,
 creator uuid not null, nonce uuid not null,unique(creator,nonce)
);
create table skillbox_private.quiz_runs(
 id uuid primary key default gen_random_uuid(),lesson uuid references skillbox_private.quiz_sets on delete cascade,
 student uuid references public.profiles on delete cascade, deadline timestamptz, selections int[] not null, flags boolean[] not null,
 revision int not null default 0,unique(student,lesson)
);
create index runs_lesson on skillbox_private.quiz_runs(lesson);
alter table skillbox_private.quiz_sets enable row level security;
alter table skillbox_private.quiz_runs enable row level security;
revoke all on skillbox_private.quiz_sets,skillbox_private.quiz_runs from public,anon,authenticated;
create function skillbox_rpc.create_assessment(cid uuid,section text,heading text,instructions text,minutes int,items text,nonce uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare lid uuid; qs jsonb:=items::jsonb; q jsonb;
begin
 perform from public.courses where id=cid and status='draft' and skillbox_private.owns(cid) for update;
 if not found then raise exception 'Draft required'; end if;
 select s.lesson into lid from skillbox_private.quiz_sets s join public.lessons l on l.id=s.lesson where s.creator=auth.uid() and s.nonce=$7 and l.course=cid;
 if found then return lid; end if;
 if qs is null or jsonb_typeof(qs)<>'array' or jsonb_array_length(qs) not between 1 and 30 or octet_length(items)>150000 then raise exception 'Use 1 to 30 questions';end if;
 for q in select value from jsonb_array_elements(qs) loop
  if jsonb_typeof(q->'prompt') is distinct from 'string' or length(trim(q->>'prompt')) not between 1 and 2000
   or jsonb_typeof(q->'choices') is distinct from 'array' or jsonb_array_length(q->'choices') not between 2 and 8
   or jsonb_typeof(q->'answer') is distinct from 'number' or (q->>'answer')::int not between 1 and jsonb_array_length(q->'choices')
   or exists(select from jsonb_array_elements(q->'choices') c where jsonb_typeof(c)<>'string' or length(trim(c#>>'{}')) not between 1 and 500)
   or (select count(distinct lower(trim(v))) from jsonb_array_elements_text(q->'choices') v)<>jsonb_array_length(q->'choices')
   then raise exception 'Invalid question or choices';end if;
 end loop;
 insert into public.lessons(course,module,title,position,kind,body,time_limit,question_count)
 select cid,section,heading,coalesce(max(position),0)+1,'quiz',instructions,minutes,jsonb_array_length(qs) from public.lessons where course=cid returning id into lid;
 insert into skillbox_private.quiz_sets values(lid,qs,auth.uid(),nonce);
 return lid;
end $$;
create function public.create_assessment(cid uuid,section text,heading text,instructions text,minutes int,items text,nonce uuid) returns uuid language sql security invoker set search_path='' as $$ select skillbox_rpc.create_assessment($1,$2,$3,$4,$5,$6,$7) $$;
revoke execute on function public.create_assessment(uuid,text,text,text,int,text,uuid),skillbox_rpc.create_assessment(uuid,text,text,text,int,text,uuid) from public,anon,authenticated;
grant execute on function public.create_assessment(uuid,text,text,text,int,text,uuid),skillbox_rpc.create_assessment(uuid,text,text,text,int,text,uuid) to authenticated;

create function skillbox_rpc.assessment(lid uuid,operation text,run_id uuid,expected int,question int,selection int,flagged boolean)
returns text language plpgsql security definer set search_path='' as $$
declare l public.lessons; r skillbox_private.quiz_runs; qs jsonb; safe jsonb; n int; score int; late boolean; uid uuid:=auth.uid();
begin
 select * into l from public.lessons where id=lid and question_count>0;
 if not found or not skillbox_private.enrolled(l.course) then raise exception 'Enrollment required';end if;
 perform from public.enrollments where course=l.course and student=uid for update;
 if not found then raise exception 'Enrollment required';end if;
 if operation is null or operation not in ('status','start','save','finish') then raise exception 'Invalid operation';end if;
 if operation='finish' and exists(select from public.attempts where id=run_id and student=uid and lesson=lid) then return '{"done":true}';end if;
 select * into r from skillbox_private.quiz_runs where student=uid and lesson=lid for update;
 if not found then
  if operation='status' then return '{}';end if;
  select count(*) into n from public.attempts where student=uid and lesson=lid;
  if operation<>'start' or n>=3 or expected is distinct from n or exists(select from public.progress where student=uid and lesson=lid and completed) then raise exception 'Refresh attempts or check attempt limit';end if;
  insert into skillbox_private.quiz_runs(lesson,student,deadline,selections,flags)
  values(lid,uid,case when l.time_limit>0 then clock_timestamp()+make_interval(mins=>l.time_limit) end,
  array_fill(0,array[l.question_count]),array_fill(false,array[l.question_count])) returning * into r;
 end if;
 select questions into strict qs from skillbox_private.quiz_sets where lesson=lid;
 late:=r.deadline is not null and clock_timestamp()>=r.deadline;
 if not late and operation in ('save','finish') and (run_id is distinct from r.id or expected is distinct from r.revision) then raise exception 'Newer draft available. Reload the quiz.';end if;
 if late or operation='finish' then
  if not late and 0=any(r.selections) then raise exception 'Answer every question first'; end if;
  select count(*) into score from jsonb_array_elements(qs) with ordinality as x(q,i) where (q->>'answer')::int=r.selections[i];
  insert into public.attempts(id,student,lesson,choice,passed,correct_count,expired)
  values(r.id,uid,lid,r.selections[1],score=l.question_count,score,late);
  delete from skillbox_private.quiz_runs where id=r.id;
  if score=l.question_count then perform skillbox_private.finish(l.course,lid,uid);end if;
  return '{"done":true}';
 end if;
 if operation='save' then
  if question is null or question not between 1 and l.question_count or selection is null or selection not between 0 and jsonb_array_length(qs->(question-1)->'choices') or flagged is null then raise exception 'Invalid choice';end if;
  update skillbox_private.quiz_runs set selections[question]=selection,flags[question]=flagged,revision=revision+1 where id=r.id returning * into r;
 end if;
 select jsonb_agg(jsonb_build_object('prompt',q->'prompt','choices',q->'choices') order by i) into safe from jsonb_array_elements(qs) with ordinality as x(q,i);
 return jsonb_build_object('id',r.id,'questions',safe,'flags',r.flags,'selections',r.selections,'revision',r.revision,
 'remaining',case when r.deadline is not null then greatest(0,ceil(extract(epoch from r.deadline-clock_timestamp()))) end)::text;
end $$;
create function public.assessment(lid uuid,operation text,run_id uuid,expected int,question int,selection int,flagged boolean) returns text language sql security invoker set search_path='' as $$ select skillbox_rpc.assessment($1,$2,$3,$4,$5,$6,$7) $$;
revoke execute on function public.assessment(uuid,text,uuid,int,int,int,boolean),skillbox_rpc.assessment(uuid,text,uuid,int,int,int,boolean) from public,anon,authenticated;
grant execute on function public.assessment(uuid,text,uuid,int,int,int,boolean),skillbox_rpc.assessment(uuid,text,uuid,int,int,int,boolean) to authenticated;

notify pgrst,'reload schema';
