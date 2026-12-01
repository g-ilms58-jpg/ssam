"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV, TONE } from "@/lib/nav";
import { AuthProvider, useAuth } from "./AuthProvider";

function ShareButton() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(window.location.origin);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
      className="w-full rounded-full border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-500 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
    >
      {done ? "✓ 링크가 복사되었습니다" : "🔗 동료 선생님께 링크 공유"}
    </button>
  );
}

function UserBox({ onNavigate }: { onNavigate?: () => void }) {
  const { profile, signOut } = useAuth();
  if (!profile) return null;
  const initial = (profile.name || profile.email).trim().charAt(0);
  return (
    <div className="rounded-2xl bg-white p-3 text-sm shadow-soft">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700" aria-hidden>
          {initial}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1 font-semibold text-gray-800">
            <span className="truncate">{profile.name || "이름 미설정"}</span>
            {profile.role === "admin" && (
              <span className="shrink-0 rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">관리자</span>
            )}
          </div>
          <div className="truncate text-xs text-gray-500">{profile.department || "부서 미설정"}</div>
        </div>
      </div>
      <div className="mt-3 flex gap-1.5 text-xs">
        <Link href="/settings" onClick={onNavigate} className="flex-1 rounded-full bg-gray-100 py-1.5 text-center text-gray-600 hover:bg-gray-200">
          내 설정
        </Link>
        <button type="button" onClick={signOut} className="flex-1 rounded-full bg-gray-100 py-1.5 text-gray-600 hover:bg-gray-200">
          로그아웃
        </button>
      </div>
    </div>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-14 w-14 text-3xl rounded-2xl" : "h-10 w-10 text-xl rounded-xl";
  return (
    <span className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-200 to-amber-100 ${box}`} aria-hidden>
      🐣
    </span>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdmin } = useAuth();
  return (
    <nav className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-5">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5 px-2">
        <Logo />
        <div>
          <div className="text-lg font-extrabold leading-tight tracking-tight text-gray-900">
            쌤비서 <span className="text-brand-500">SSAM</span>
          </div>
          <div className="text-[11px] text-gray-500">선생님의 스마트 업무 파트너</div>
        </div>
      </Link>

      <Link
        href="/"
        onClick={onNavigate}
        className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition ${
          pathname === "/" ? "bg-white font-semibold text-gray-900 shadow-soft" : "text-gray-600 hover:bg-white/70"
        }`}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100 text-base" aria-hidden>🏠</span>
        홈
      </Link>

      {NAV.filter((s) => !s.adminOnly || isAdmin).map((section) => (
        <div key={section.title}>
          <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wide text-gray-400">{section.title}</div>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const tone = TONE[item.tone];
              if (!item.href)
                return (
                  <li key={item.label} className="flex items-center gap-2.5 px-2.5 py-1.5 text-sm text-gray-400">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-base opacity-60" aria-hidden>
                      {item.icon}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px]">준비 중</span>
                  </li>
                );
              const active = pathname === item.href;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-sm transition ${
                      active ? "bg-white font-semibold text-gray-900 shadow-soft" : "text-gray-600 hover:bg-white/70 hover:text-gray-900"
                    }`}
                  >
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-base ${active ? tone.tile : tone.soft}`} aria-hidden>
                      {item.icon}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    {active && <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto space-y-2.5 pt-2">
        <UserBox onNavigate={onNavigate} />
        <ShareButton />
      </div>
    </nav>
  );
}

function CenterMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-background to-amber-50 px-4">
      <div className="w-full max-w-md rounded-3xl border border-gray-200/70 bg-white p-8 text-center shadow-lift">{children}</div>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-gray-500">
      <span className="animate-bounce text-4xl" aria-hidden>🐣</span>
      <p className="text-sm">쌤비서를 준비하고 있어요…</p>
    </div>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { loading, user, profile, signOut } = useAuth();
  if (loading || !user) return <Loading />;
  if (!profile)
    return (
      <CenterMessage>
        <p className="font-semibold">계정 정보를 불러오지 못했습니다.</p>
        <p className="mt-2 text-sm text-gray-500">잠시 후 새로고침해 주세요. 계속되면 관리자에게 문의하세요.</p>
        <button type="button" onClick={signOut} className="mt-4 text-sm text-brand-600 hover:underline">로그아웃</button>
      </CenterMessage>
    );
  if (profile.role === "pending")
    return (
      <CenterMessage>
        <div className="text-4xl">⏳</div>
        <p className="mt-3 text-lg font-semibold">관리자 승인을 기다리고 있어요</p>
        <p className="mt-2 text-sm text-gray-500">
          {profile.email} 계정으로 가입 신청되었습니다.
          <br />
          관리자가 승인하면 바로 사용할 수 있습니다.
        </p>
        <div className="mt-5 flex justify-center gap-4 text-sm">
          <button type="button" onClick={() => window.location.reload()} className="text-brand-600 hover:underline">새로고침</button>
          <button type="button" onClick={signOut} className="text-gray-500 hover:underline">로그아웃</button>
        </div>
      </CenterMessage>
    );
  return <>{children}</>;
}

function ProfileNudge() {
  const { profile } = useAuth();
  const pathname = usePathname();
  if (!profile || (profile.name && profile.department) || pathname === "/settings") return null;
  return (
    <div className="mx-4 mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:mx-8">
      <span aria-hidden>👋</span>
      <span className="flex-1">이름과 소속 부서를 설정하면 양식 등록·검색이 편해집니다.</span>
      <Link href="/settings" className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-amber-800 shadow-soft hover:bg-amber-100">
        내 설정으로 이동 →
      </Link>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-gray-200/60 bg-[#f7f1e9] lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-gray-900/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-[#f7f1e9] shadow-xl">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200/60 bg-background/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="rounded-xl p-1.5 text-gray-600 hover:bg-gray-100" aria-label="메뉴 열기">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link href="/" className="flex items-center gap-2 font-extrabold text-gray-900">
            <span aria-hidden>🐣</span> 쌤비서 <span className="text-brand-500">SSAM</span>
          </Link>
        </header>
        <ProfileNudge />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare = pathname.startsWith("/login") || pathname.startsWith("/auth");
  return (
    <AuthProvider>
      {bare ? (
        children
      ) : (
        <Gate>
          <Shell>{children}</Shell>
        </Gate>
      )}
    </AuthProvider>
  );
}
