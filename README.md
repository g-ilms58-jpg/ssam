# 쌤비서 SSAM

> 선생님의 업무는 가볍게, 수업은 풍성하게!

교직원이 메시지, 내부결재 기안문, 운영계획서 등 학교 업무 문서를 간편하게 작성하고 양식을 공유하는 웹앱입니다.

## 구성

| 구분 | 서비스 | 위치 |
|---|---|---|
| 코드 저장소 | GitHub | https://github.com/g-ilms58-jpg/ssam (비공개) |
| 배포 | Vercel | 프로젝트 `ssam` (팀 sunny) — `main`에 push하면 자동 배포 |
| DB·인증 | Supabase | 프로젝트 `ssam` (서울 리전, ref `kphdiajjmjphwiueirhs`) |
| 프레임워크 | Next.js 16 + TypeScript + Tailwind | `src/` |

## 로그인·권한 (2차)

- Google 로그인 (Google Cloud 프로젝트 `ssam-login`, OAuth 대상: **내부** → 학교 Workspace 계정만 로그인 가능)
- 첫 로그인 계정이 관리자. 이후 가입자는 `승인 대기` → 관리자가 사용자 관리에서 승인
  (학교·부서 설정의 '자동 승인 도메인'에 넣은 도메인은 즉시 승인)
- DB 스키마: `supabase/migrations/` — 학교망에서 DB 직접 접속이 막혀 Supabase 대시보드 SQL Editor로 적용함
- 개인 문서(documents)는 RLS로 본인만 접근, 관리자도 열람 불가

## 로컬 실행

```powershell
npm install
npm run dev
```

브라우저에서 http://localhost:3000 접속.

환경변수는 `.env.local`에 있습니다 (git에 올라가지 않음). 새 PC에서는 `.env.example`을 복사해 값을 채우세요.

## 이 PC의 네트워크 메모

학교망 필터가 `api.github.com`과 SSH 22번 포트를 차단합니다.
- git push는 SSH 443 포트(`ssh.github.com`)로 우회하도록 `~/.ssh/config`에 설정되어 있습니다.
- GitHub CLI(`gh`)는 이 네트워크에서 동작하지 않습니다.
- Vercel CLI는 한글 컴퓨터 이름 때문에 로그인 오류가 나므로, Vercel 설정은 웹 대시보드에서 합니다.
