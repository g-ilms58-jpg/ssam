-- 쌤비서 4차 개발: AI 사용 기록 (사용량 제한·현황용. 문서 내용은 저장하지 않음)
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  task text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);
create index ai_usage_user_day_idx on public.ai_usage (user_id, created_at desc);

alter table public.ai_usage enable row level security;

create policy "ai_usage: 본인 기록 추가" on public.ai_usage for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_member());
create policy "ai_usage: 본인·관리자 조회" on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

revoke all on public.ai_usage from anon;
revoke update, delete on public.ai_usage from authenticated;
