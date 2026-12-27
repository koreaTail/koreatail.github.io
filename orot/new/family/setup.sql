-- 오롯이교회 '우리끼리' 저장소 만들기
-- Supabase > SQL Editor 에 통째로 붙여 넣고 한 번 실행합니다.
-- 표는 모두 잠가 두고, 아래 함수로만 읽고 씁니다. 함수마다 승인된 사람인지 확인합니다.

create table public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  status text not null default 'pending' check (status in ('pending','approved','blocked')),
  role text not null default 'member' check (role in ('member','admin')),
  agreed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table public.prayers (
  id bigint generated always as identity primary key,
  author uuid not null references public.members(id) on delete cascade,
  kind text not null check (kind in ('기도문','기도제목')),
  body text not null check (char_length(body) between 1 and 3000),
  hide_name boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.prayed (
  prayer bigint not null references public.prayers(id) on delete cascade,
  member uuid not null references public.members(id) on delete cascade,
  primary key (prayer, member)
);
create index on public.prayers (author);
create index on public.prayed (member);

alter table public.members enable row level security;
alter table public.prayers enable row level security;
alter table public.prayed enable row level security;
revoke all on public.members, public.prayers, public.prayed from public, anon, authenticated;

create schema if not exists orot_private;
revoke all on schema orot_private from public, anon, authenticated;

create function orot_private.need(want_admin boolean) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.members m where m.id = me and m.status = 'approved' and (not want_admin or m.role = 'admin'))
  then raise exception 'not allowed' using errcode = '42501'; end if;
  return me;
end $$;

-- 내 상태
create function public.orot_me() returns table (name text, status text, role text)
language sql stable security definer set search_path = '' as $$
  select m.name, m.status, m.role from public.members m where m.id = auth.uid() $$;

-- 가입 신청: 언제나 '기다림' 상태로만 들어간다
create function public.orot_join(p_name text, p_agree boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login first' using errcode = '42501'; end if;
  if p_agree is not true then raise exception 'consent needed' using errcode = '22023'; end if;
  insert into public.members (id, name) values (auth.uid(), btrim(p_name)) on conflict (id) do nothing;
end $$;

-- 탈퇴: 내 글까지 함께 지운다. 막힌 사람은 다시 가입하지 못하도록 지우지 않는다
create function public.orot_leave() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login first' using errcode = '42501'; end if;
  if exists (select 1 from public.members where id = auth.uid() and status = 'blocked') then raise exception 'not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.members where id = auth.uid() and role = 'admin' and status = 'approved')
    and (select count(*) from public.members where role = 'admin' and status = 'approved') = 1
  then raise exception 'last admin' using errcode = '22023'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- 관리자
create function public.orot_members() returns table (id uuid, name text, status text, role text, created_at timestamptz, me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform orot_private.need(true);
  return query select m.id, m.name, m.status, m.role, m.created_at, m.id = auth.uid() from public.members m
    order by (m.status = 'pending') desc, m.name;
end $$;
create function public.orot_set_member(p_id uuid, p_status text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if orot_private.need(true) = p_id then raise exception 'cannot change yourself' using errcode = '22023'; end if;
  update public.members set status = p_status, role = case when p_status = 'approved' then p_role else 'member' end where id = p_id;
end $$;

-- 기도: 이름을 숨긴 글은 이름 자체를 내보내지 않는다
create function public.orot_prayers() returns table (id bigint, kind text, body text, name text, created_at timestamptz, mine boolean, prayed boolean, together bigint)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := orot_private.need(false);
begin
  return query select p.id, p.kind, p.body, case when p.hide_name then null else m.name end, p.created_at, p.author = me,
    exists (select 1 from public.prayed y where y.prayer = p.id and y.member = me),
    (select count(*) from public.prayed y where y.prayer = p.id)
  from public.prayers p join public.members m on m.id = p.author order by p.created_at desc, p.id desc limit 100;
end $$;
create function public.orot_add_prayer(p_kind text, p_body text, p_hide boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := orot_private.need(false);
begin
  if (select count(*) from public.prayers where author = me and created_at > now() - interval '1 day') >= 20
  then raise exception 'too many' using errcode = '22023'; end if;
  insert into public.prayers (author, kind, body, hide_name) values (me, p_kind, btrim(p_body), coalesce(p_hide, false));
end $$;
create function public.orot_pray(p_id bigint, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := orot_private.need(false);
begin
  if p_on then insert into public.prayed values (p_id, me) on conflict do nothing;
  else delete from public.prayed where prayer = p_id and member = me; end if;
end $$;
create function public.orot_delete_prayer(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := orot_private.need(false);
begin
  delete from public.prayers where id = p_id and (author = me or exists (select 1 from public.members where id = me and role = 'admin'));
end $$;

revoke execute on all functions in schema orot_private from public, anon, authenticated;
revoke execute on function public.orot_me(), public.orot_join(text, boolean), public.orot_leave(), public.orot_members(),
  public.orot_set_member(uuid, text, text), public.orot_prayers(), public.orot_add_prayer(text, text, boolean),
  public.orot_pray(bigint, boolean), public.orot_delete_prayer(bigint) from public, anon;
grant execute on function public.orot_me(), public.orot_join(text, boolean), public.orot_leave(), public.orot_members(),
  public.orot_set_member(uuid, text, text), public.orot_prayers(), public.orot_add_prayer(text, text, boolean),
  public.orot_pray(bigint, boolean), public.orot_delete_prayer(bigint) to authenticated;

-- 첫 관리자 정하기: 홈페이지에서 카카오로 가입 신청을 한 뒤,
-- 아래 줄의 이름을 바꾸고 맨 앞 -- 를 지워 이 한 줄만 따로 실행합니다. (결과가 1 row 인지 꼭 확인)
-- update public.members set status = 'approved', role = 'admin' where name = '내 이름' and status = 'pending';
