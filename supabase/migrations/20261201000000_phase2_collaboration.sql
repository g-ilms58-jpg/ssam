-- 쌤비서 2차 개발: 교직원 계정·권한, 공용 양식 자료실, 즐겨찾기, 개인 문서함
-- 원칙: 모든 표에 RLS. 개인 문서는 본인만(관리자 포함 누구도 열람 불가).

-- ───────── 기본 타입 ─────────
create type public.user_role as enum ('pending', 'member', 'admin');
create type public.template_status as enum ('private', 'pending', 'public', 'rejected');

-- ───────── 학교 설정 · 부서 ─────────
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  school_name text not null default '',
  allowed_domains text[] not null default '{}'  -- 이 도메인 메일은 가입 즉시 승인
);
insert into public.app_settings default values;

create table public.departments (
  id bigint generated always as identity primary key,
  name text not null unique,
  sort int not null default 0
);
insert into public.departments (name, sort) values
  ('교무부', 1), ('연구부', 2), ('학생부', 3), ('진로진학부', 4), ('정보부', 5),
  ('과학부', 6), ('체육부', 7), ('1학년부', 8), ('2학년부', 9), ('3학년부', 10),
  ('행정실', 11), ('기타', 99);

-- ───────── 교직원 프로필 ─────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text not null default '',
  department text not null default '',
  role public.user_role not null default 'pending',
  default_tone text not null default '정중하게',
  created_at timestamptz not null default now()
);

-- 권한 확인 함수 (RLS 안에서 재귀 없이 쓰기 위해 security definer)
create function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('member', 'admin') from public.profiles where id = auth.uid()), false)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- 가입 시 프로필 자동 생성: 첫 사용자는 관리자, 허용 도메인은 바로 승인, 나머지는 승인 대기
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  domains text[];
  r public.user_role := 'pending';
begin
  select allowed_domains into domains from public.app_settings where id = 1;
  if lower(split_part(new.email, '@', 2)) = any (domains) then
    r := 'member';
  end if;
  if not exists (select 1 from public.profiles) then
    r := 'admin';
  end if;
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    r
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 관리자: 교직원 권한 변경 (본인 권한은 변경 불가)
create function public.set_user_role(target uuid, new_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception '관리자만 변경할 수 있습니다.'; end if;
  if target = auth.uid() then raise exception '본인의 권한은 변경할 수 없습니다.'; end if;
  update public.profiles set role = new_role where id = target;
end $$;

-- ───────── 문서 양식 ─────────
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  author_name text not null default '',
  title text not null check (length(trim(title)) > 0),
  doc_type text not null default 'other',  -- message | draft | purchase | other
  department text not null default '',
  tags text[] not null default '{}',
  description text not null default '',
  body text not null default '',
  content jsonb,                            -- 작성 화면 입력값 (불러오기용)
  status public.template_status not null default 'private',
  reject_reason text not null default '',
  version int not null default 1,
  use_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles on delete set null,
  reviewed_at timestamptz
);
create index templates_status_idx on public.templates (status, updated_at desc);
create index templates_owner_idx on public.templates (owner_id);

create table public.template_versions (
  id bigint generated always as identity primary key,
  template_id uuid not null references public.templates on delete cascade,
  version int not null,
  title text not null,
  body text not null,
  content jsonb,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
create index template_versions_tid_idx on public.template_versions (template_id, version desc);

create function public.templates_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.owner_id := auth.uid();
  new.author_name := coalesce((select nullif(name, '') from public.profiles where id = auth.uid()), '');
  new.version := 1;
  new.use_count := 0;
  new.created_at := now();
  new.updated_at := now();
  if not public.is_admin() then
    if new.status not in ('private', 'pending') then new.status := 'pending'; end if;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.reject_reason := '';
  elsif new.status = 'public' then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end $$;

create trigger templates_before_insert
  before insert on public.templates
  for each row execute function public.templates_before_insert();

create function public.templates_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.owner_id := old.owner_id;
  new.author_name := old.author_name;
  new.created_at := old.created_at;
  new.use_count := old.use_count;
  new.updated_at := now();

  -- 내용이 바뀌면 이전 버전을 이력으로 남김
  if (new.title, new.body, new.content, new.doc_type, new.department, new.tags, new.description)
     is distinct from (old.title, old.body, old.content, old.doc_type, old.department, old.tags, old.description) then
    insert into public.template_versions (template_id, version, title, body, content, changed_by)
    values (old.id, old.version, old.title, old.body, old.content, auth.uid());
    new.version := old.version + 1;
    -- 관리자가 아닌 사람이 공개 양식을 고치면 다시 승인을 받아야 함
    if not public.is_admin() and old.status = 'public' then new.status := 'pending'; end if;
  end if;

  if public.is_admin() then
    if new.status is distinct from old.status and new.status in ('public', 'rejected') then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
    end if;
    if new.status <> 'rejected' then new.reject_reason := ''; end if;
  else
    -- 일반 교직원은 공개·반려로 직접 바꿀 수 없음 (공유 신청 = pending)
    if new.status is distinct from old.status and new.status in ('public', 'rejected') then
      new.status := 'pending';
    end if;
    new.reviewed_by := old.reviewed_by;
    new.reviewed_at := old.reviewed_at;
    new.reject_reason := case when new.status = 'rejected' then old.reject_reason else '' end;
  end if;
  return new;
end $$;

create trigger templates_before_update
  before update on public.templates
  for each row execute function public.templates_before_update();

-- 양식 사용 횟수 (추천 정렬용)
create function public.increment_template_use(tid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.templates set use_count = use_count + 1
  where id = tid and status = 'public' and public.is_member();
$$;

-- ───────── 즐겨찾기 ─────────
create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  template_id uuid not null references public.templates on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, template_id)
);

-- ───────── 개인 문서함 ─────────
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  doc_type text not null,
  title text not null default '',
  body text not null default '',
  content jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index documents_owner_idx on public.documents (owner_id, updated_at desc);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger documents_touch before update on public.documents
  for each row execute function public.touch_updated_at();

-- ───────── RLS ─────────
alter table public.app_settings enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.templates enable row level security;
alter table public.template_versions enable row level security;
alter table public.favorites enable row level security;
alter table public.documents enable row level security;

create policy "settings: 교직원 조회" on public.app_settings for select to authenticated using (public.is_member());
create policy "settings: 관리자 수정" on public.app_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "departments: 로그인 사용자 조회" on public.departments for select to authenticated using (true);
create policy "departments: 관리자 추가" on public.departments for insert to authenticated with check (public.is_admin());
create policy "departments: 관리자 수정" on public.departments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "departments: 관리자 삭제" on public.departments for delete to authenticated using (public.is_admin());

create policy "profiles: 본인 또는 관리자 조회" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy "profiles: 본인 수정" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- 역할(role)은 set_user_role 함수로만 변경
revoke update on public.profiles from authenticated, anon;
grant update (name, department, default_tone) on public.profiles to authenticated;

create policy "templates: 조회" on public.templates for select to authenticated using (
  owner_id = (select auth.uid())
  or (status = 'public' and public.is_member())
  or (status <> 'private' and public.is_admin())
);
create policy "templates: 교직원 등록" on public.templates for insert to authenticated
  with check (public.is_member());
create policy "templates: 본인·관리자 수정" on public.templates for update to authenticated
  using ((owner_id = (select auth.uid()) and public.is_member()) or (status <> 'private' and public.is_admin()))
  with check ((owner_id = (select auth.uid()) and public.is_member()) or (status <> 'private' and public.is_admin()));
create policy "templates: 본인·관리자 삭제" on public.templates for delete to authenticated
  using (owner_id = (select auth.uid()) or (status <> 'private' and public.is_admin()));

create policy "versions: 양식을 볼 수 있으면 이력 조회" on public.template_versions for select to authenticated
  using (exists (select 1 from public.templates t where t.id = template_id));

create policy "favorites: 본인만" on public.favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_member());

create policy "documents: 본인만" on public.documents for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and public.is_member());

-- 비로그인(anon)은 어떤 표에도 접근 불가
revoke all on public.app_settings, public.departments, public.profiles, public.templates,
  public.template_versions, public.favorites, public.documents from anon;
revoke execute on function public.set_user_role, public.increment_template_use from anon;
