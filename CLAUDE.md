@AGENTS.md

# 쌤비서(SSAM) — 교직원 공동 업무 지원 웹앱

## 스택
- Next.js 16 (App Router, `src/`, TypeScript, Tailwind v4) — 미들웨어는 `src/proxy.ts` (Next 16 규칙)
- Supabase: 인증·DB. 클라이언트는 `src/lib/supabase/{client,server,proxy}.ts`
- 배포: GitHub `main` push → Vercel 자동 배포
- 환경변수: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`.env.local`, Vercel에도 동일하게 등록)

## 명령어
- 개발 서버: `npm run dev` / 빌드 확인: `npm run build` / 린트: `npm run lint`
- Supabase CLI: `npx supabase ...` (DB 변경은 `supabase/migrations/`에 마이그레이션으로 작성 후 `npx supabase db push`)

## 원칙
- 날짜·요일·금액 한글 변환·번호 정렬 등 규칙 기반 기능은 AI가 아닌 일반 코드로 구현
- 모든 테이블에 RLS 적용: 개인 문서는 본인만, 관리자도 타인 개인 문서 열람 불가
- AI API 키는 서버(환경변수)에만 보관, 학생 개인정보 입력 제한
- 실제 결재·메시지 자동 발송 기능은 만들지 않음

## 개발 단계
1차 기본 문서 작성(메시지·기안·품의, 자동 계산) → 2차 로그인·공용 자료실·개인 문서함 → 3차 운영계획서·결과보고서·일괄 생성·다운로드 → 4차 AI 기능
