-- 《當最後一個報紙檔消失》即時課堂系統
-- 在 Supabase Dashboard > SQL Editor 整段執行一次。
-- 安全原則：瀏覽器不能直接讀寫資料表，只能呼叫下面受限制的 RPC functions。

create extension if not exists pgcrypto;

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  join_code text not null unique,
  teacher_id uuid not null,
  group_count integer not null check (group_count between 5 and 10),
  stage_key text not null default 'lobby',
  status text not null default 'open' check (status in ('open','locked','closed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '12 hours')
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  code text not null,
  name text,
  claim_token_hash text,
  claimed_at timestamptz,
  unique(session_id, code)
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  stage_key text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(session_id, group_id, stage_key)
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  voter_token_hash text not null,
  category text not null check (category in ('professional','clickbait')),
  target_group_id uuid not null references public.groups(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(session_id, voter_token_hash, category)
);

alter table public.sessions enable row level security;
alter table public.groups enable row level security;
alter table public.submissions enable row level security;
alter table public.votes enable row level security;

revoke all on public.sessions, public.groups, public.submissions, public.votes from anon, authenticated;

create or replace function public.hash_token(p_token text)
returns text language sql immutable as $$
  select encode(digest(coalesce(p_token,''), 'sha256'), 'hex')
$$;

create or replace function public.make_join_code()
returns text language plpgsql as $$
declare
  v_code text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i integer;
begin
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::integer, 1);
    end loop;
    exit when not exists (select 1 from public.sessions where join_code = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function public.session_json(p_session public.sessions)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', p_session.id,
    'join_code', p_session.join_code,
    'group_count', p_session.group_count,
    'stage_key', p_session.stage_key,
    'status', p_session.status,
    'created_at', p_session.created_at,
    'expires_at', p_session.expires_at
  )
$$;

create or replace function public.groups_json(p_session_id uuid)
returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'code', g.code,
    'name', g.name,
    'claimed', g.claim_token_hash is not null
  ) order by g.code), '[]'::jsonb)
  from public.groups g where g.session_id = p_session_id
$$;

create or replace function public.approved_submissions_json(p_session_id uuid)
returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'group_code', g.code,
    'group_name', g.name,
    'stage_key', s.stage_key,
    'payload', s.payload,
    'status', s.status,
    'updated_at', s.updated_at
  ) order by s.stage_key, g.code), '[]'::jsonb)
  from public.submissions s
  join public.groups g on g.id = s.group_id
  where s.session_id = p_session_id and s.status = 'approved'
$$;

create or replace function public.vote_results_json(p_session_id uuid)
returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(x order by x->>'category', (x->>'votes')::integer desc), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'category', v.category,
      'group_code', g.code,
      'group_name', g.name,
      'votes', count(*)::integer
    ) as x
    from public.votes v
    join public.groups g on g.id = v.target_group_id
    where v.session_id = p_session_id
    group by v.category, g.code, g.name
  ) q
$$;

-- Teacher functions ---------------------------------------------------------

create or replace function public.teacher_create_session(p_group_count integer)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_session public.sessions;
  i integer;
begin
  if auth.uid() is null then raise exception 'Teacher login required'; end if;
  if p_group_count < 5 or p_group_count > 10 then raise exception 'Group count must be 5-10'; end if;

  insert into public.sessions(join_code, teacher_id, group_count)
  values (public.make_join_code(), auth.uid(), p_group_count)
  returning * into v_session;

  for i in 0..(p_group_count - 1) loop
    insert into public.groups(session_id, code)
    values (v_session.id, chr(65 + i));
  end loop;

  return jsonb_build_object(
    'session', public.session_json(v_session),
    'groups', public.groups_json(v_session.id)
  );
end;
$$;

create or replace function public.teacher_get_session(p_session_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare v_session public.sessions;
begin
  select * into v_session from public.sessions
  where id = p_session_id and teacher_id = auth.uid();
  if not found then raise exception 'Session not found or not yours'; end if;

  return jsonb_build_object(
    'session', public.session_json(v_session),
    'groups', public.groups_json(v_session.id),
    'submissions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'group_code', g.code, 'group_name', g.name,
        'stage_key', s.stage_key, 'payload', s.payload,
        'status', s.status, 'created_at', s.created_at, 'updated_at', s.updated_at
      ) order by s.updated_at desc)
      from public.submissions s join public.groups g on g.id = s.group_id
      where s.session_id = v_session.id
    ), '[]'::jsonb),
    'vote_results', public.vote_results_json(v_session.id)
  );
end;
$$;

create or replace function public.teacher_list_sessions()
returns jsonb
language sql security definer set search_path = public
as $$
  select coalesce(jsonb_agg(public.session_json(s) order by s.created_at desc), '[]'::jsonb)
  from public.sessions s where s.teacher_id = auth.uid()
$$;

create or replace function public.teacher_set_stage(p_session_id uuid, p_stage_key text, p_status text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare v_session public.sessions;
begin
  if p_status not in ('open','locked','closed') then raise exception 'Invalid status'; end if;
  update public.sessions
  set stage_key = p_stage_key, status = p_status
  where id = p_session_id and teacher_id = auth.uid()
  returning * into v_session;
  if not found then raise exception 'Session not found or not yours'; end if;
  return public.session_json(v_session);
end;
$$;

create or replace function public.teacher_moderate(p_submission_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_status not in ('pending','approved','hidden') then raise exception 'Invalid status'; end if;
  update public.submissions s set status = p_status, updated_at = now()
  from public.sessions sess
  where s.id = p_submission_id and sess.id = s.session_id and sess.teacher_id = auth.uid();
  if not found then raise exception 'Submission not found or not yours'; end if;
end;
$$;

create or replace function public.teacher_delete_session(p_session_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.sessions where id = p_session_id and teacher_id = auth.uid();
  if not found then raise exception 'Session not found or not yours'; end if;
end;
$$;

-- Student / projector functions --------------------------------------------

create or replace function public.student_join(p_join_code text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare v_session public.sessions;
begin
  select * into v_session from public.sessions
  where join_code = upper(trim(p_join_code)) and expires_at > now() and status <> 'closed';
  if not found then raise exception 'Join code not found, expired or closed'; end if;
  return jsonb_build_object(
    'session', public.session_json(v_session),
    'groups', public.groups_json(v_session.id)
  );
end;
$$;

create or replace function public.student_claim_group(
  p_join_code text, p_group_code text, p_group_name text, p_claim_token text
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_group public.groups;
begin
  if length(coalesce(p_claim_token,'')) < 20 then raise exception 'Invalid claim token'; end if;
  if length(trim(coalesce(p_group_name,''))) < 1 or length(trim(p_group_name)) > 40 then
    raise exception 'Newspaper name must be 1-40 characters';
  end if;

  select * into v_session from public.sessions
  where join_code = upper(trim(p_join_code)) and expires_at > now() and status = 'open';
  if not found then raise exception 'Session is not open'; end if;

  select * into v_group from public.groups
  where session_id = v_session.id and code = upper(trim(p_group_code)) for update;
  if not found then raise exception 'Group not found'; end if;

  if v_group.claim_token_hash is not null
     and v_group.claim_token_hash <> public.hash_token(p_claim_token) then
    raise exception 'This group has already been claimed by another device';
  end if;

  update public.groups
  set name = trim(p_group_name),
      claim_token_hash = public.hash_token(p_claim_token),
      claimed_at = coalesce(claimed_at, now())
  where id = v_group.id
  returning * into v_group;

  return jsonb_build_object(
    'session', public.session_json(v_session),
    'group', jsonb_build_object('id', v_group.id, 'code', v_group.code, 'name', v_group.name)
  );
end;
$$;

create or replace function public.student_get_state(
  p_join_code text, p_group_code text, p_claim_token text
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_group public.groups;
begin
  select * into v_session from public.sessions
  where join_code = upper(trim(p_join_code)) and expires_at > now();
  if not found then raise exception 'Session not found or expired'; end if;

  select * into v_group from public.groups
  where session_id = v_session.id and code = upper(trim(p_group_code))
    and claim_token_hash = public.hash_token(p_claim_token);
  if not found then raise exception 'Group claim not recognised'; end if;

  return jsonb_build_object(
    'session', public.session_json(v_session),
    'groups', public.groups_json(v_session.id),
    'my_group', jsonb_build_object('id', v_group.id, 'code', v_group.code, 'name', v_group.name),
    'approved_submissions', public.approved_submissions_json(v_session.id),
    'my_submissions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'stage_key', s.stage_key, 'payload', s.payload,
        'status', s.status, 'updated_at', s.updated_at
      ) order by s.updated_at desc)
      from public.submissions s where s.group_id = v_group.id
    ), '[]'::jsonb),
    'vote_results', public.vote_results_json(v_session.id)
  );
end;
$$;

create or replace function public.projector_get_state(p_join_code text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare v_session public.sessions;
begin
  select * into v_session from public.sessions
  where join_code = upper(trim(p_join_code)) and expires_at > now();
  if not found then raise exception 'Session not found or expired'; end if;
  return jsonb_build_object(
    'session', public.session_json(v_session),
    'groups', public.groups_json(v_session.id),
    'approved_submissions', public.approved_submissions_json(v_session.id),
    'vote_results', public.vote_results_json(v_session.id)
  );
end;
$$;

create or replace function public.student_submit(
  p_join_code text, p_group_code text, p_claim_token text,
  p_stage_key text, p_payload jsonb
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_group public.groups;
  v_submission public.submissions;
begin
  if octet_length(coalesce(p_payload::text,'')) > 30000 then
    raise exception 'Submission is too long';
  end if;

  select * into v_session from public.sessions
  where join_code = upper(trim(p_join_code)) and expires_at > now() and status = 'open';
  if not found then raise exception 'Session is not open for submissions'; end if;
  if v_session.stage_key <> p_stage_key then
    raise exception 'Teacher has moved to another stage';
  end if;

  select * into v_group from public.groups
  where session_id = v_session.id and code = upper(trim(p_group_code))
    and claim_token_hash = public.hash_token(p_claim_token);
  if not found then raise exception 'Group claim not recognised'; end if;

  insert into public.submissions(session_id, group_id, stage_key, payload, status)
  values (v_session.id, v_group.id, p_stage_key, p_payload, 'pending')
  on conflict (session_id, group_id, stage_key)
  do update set payload = excluded.payload, status = 'pending', updated_at = now()
  returning * into v_submission;

  return jsonb_build_object('id', v_submission.id, 'status', v_submission.status,
                            'updated_at', v_submission.updated_at);
end;
$$;

create or replace function public.student_vote(
  p_join_code text, p_voter_token text, p_category text, p_target_group_code text
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_session public.sessions;
  v_group public.groups;
begin
  if length(coalesce(p_voter_token,'')) < 20 then raise exception 'Invalid voter token'; end if;
  if p_category not in ('professional','clickbait') then raise exception 'Invalid category'; end if;

  select * into v_session from public.sessions
  where join_code = upper(trim(p_join_code)) and expires_at > now()
    and status = 'open' and stage_key = 'headline_vote';
  if not found then raise exception 'Voting is not open'; end if;

  select * into v_group from public.groups
  where session_id = v_session.id and code = upper(trim(p_target_group_code));
  if not found then raise exception 'Target group not found'; end if;

  insert into public.votes(session_id, voter_token_hash, category, target_group_id)
  values (v_session.id, public.hash_token(p_voter_token), p_category, v_group.id)
  on conflict (session_id, voter_token_hash, category)
  do update set target_group_id = excluded.target_group_id, created_at = now();
end;
$$;

-- Function permissions ------------------------------------------------------
revoke all on function public.hash_token(text) from public, anon, authenticated;
revoke all on function public.make_join_code() from public, anon, authenticated;
revoke all on function public.session_json(public.sessions) from public, anon, authenticated;
revoke all on function public.groups_json(uuid) from public, anon, authenticated;
revoke all on function public.approved_submissions_json(uuid) from public, anon, authenticated;
revoke all on function public.vote_results_json(uuid) from public, anon, authenticated;

revoke all on function public.teacher_create_session(integer) from public, anon;
revoke all on function public.teacher_get_session(uuid) from public, anon;
revoke all on function public.teacher_list_sessions() from public, anon;
revoke all on function public.teacher_set_stage(uuid,text,text) from public, anon;
revoke all on function public.teacher_moderate(uuid,text) from public, anon;
revoke all on function public.teacher_delete_session(uuid) from public, anon;
grant execute on function public.teacher_create_session(integer) to authenticated;
grant execute on function public.teacher_get_session(uuid) to authenticated;
grant execute on function public.teacher_list_sessions() to authenticated;
grant execute on function public.teacher_set_stage(uuid,text,text) to authenticated;
grant execute on function public.teacher_moderate(uuid,text) to authenticated;
grant execute on function public.teacher_delete_session(uuid) to authenticated;

revoke all on function public.student_join(text) from public;
revoke all on function public.student_claim_group(text,text,text,text) from public;
revoke all on function public.student_get_state(text,text,text) from public;
revoke all on function public.projector_get_state(text) from public;
revoke all on function public.student_submit(text,text,text,text,jsonb) from public;
revoke all on function public.student_vote(text,text,text,text) from public;
grant execute on function public.student_join(text) to anon, authenticated;
grant execute on function public.student_claim_group(text,text,text,text) to anon, authenticated;
grant execute on function public.student_get_state(text,text,text) to anon, authenticated;
grant execute on function public.projector_get_state(text) to anon, authenticated;
grant execute on function public.student_submit(text,text,text,text,jsonb) to anon, authenticated;
grant execute on function public.student_vote(text,text,text,text) to anon, authenticated;
