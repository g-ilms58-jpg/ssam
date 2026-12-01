-- 쌤비서 3차 개발: 업무 인수인계 자료실 (부서별 반복 업무와 작성 방법)
create table public.handover_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  author_name text not null default '',
  department text not null default '',
  title text not null check (length(trim(title)) > 0),
  timing text not null default '',
  body text not null default '',
  links text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index handover_notes_dept_idx on public.handover_notes (department, timing);

create function public.handover_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.author_name := coalesce((select nullif(name, '') from public.profiles where id = auth.uid()), '');
    new.created_at := now();
  else
    new.owner_id := old.owner_id;
    new.author_name := old.author_name;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger handover_before_write
  before insert or update on public.handover_notes
  for each row execute function public.handover_before_write();

alter table public.handover_notes enable row level security;

create policy "handover: 교직원 조회" on public.handover_notes for select to authenticated using (public.is_member());
create policy "handover: 교직원 작성" on public.handover_notes for insert to authenticated with check (public.is_member());
create policy "handover: 작성자·관리자 수정" on public.handover_notes for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin())
  with check (owner_id = (select auth.uid()) or public.is_admin());
create policy "handover: 작성자·관리자 삭제" on public.handover_notes for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin());

revoke all on public.handover_notes from anon;
