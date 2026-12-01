"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV } from "@/lib/nav";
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
      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
    >
      {done ? "✓ 링크가 복사되었습니다" : "🔗 웹앱 링크 공유"}
    </button>
  );
}

function UserBox() {
  const { profile, signOut } = useAuth();
  if (!profile) return null;
  return (
    <div className="rounded-lg bg-gray-50 p-3 text-sm">
      <div className="font-medium">
        {profile.name || "이름 미설정"}
        {profile.role === "admin" && <span className="ml-1 rounded bg-brand-100 px-1.5 py-0.5 text-[10px] text-brand-700">관리자</span>}
      </div>
      <div className="truncate text-xs text-gray-500">{profile.department || "부서 미설정"} · {profile.email}</div>
      <div className="mt-2 flex gap-3 text-xs">
        <Link href="/settings" className="text-brand-600 hover:underline">내 설정</Link>
        <button type="button" onClick={signOut} className="text-gray-500 hover:underline">로그아웃</button>
      </div>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdmin } = useAuth();
  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <Link href="/" onClick={onNavigate} className="block px-2">
        <div className="text-xl font-bold text-brand-600">쌤비서 SSAM</div>
        <div className="text-xs text-gray-500">선생님의 스마트 업무 파트너</div>
      </Link>
      {NAV.filter((s) => !s.adminOnly || isAdmin).map((section) => (
        <div key={section.title}>
          <div className="mb-1 px-2 text-xs font-semibold text-gray-400">{section.title}</div>
          <ul className="space-y-0.5">
            {section.items.map((item) =>
              item.href ? (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={`block rounded-lg px-2 py-1.5 text-sm ${
                      pathname === item.href
                        ? "bg-brand-50 font-semibold text-brand-700"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ) : (
                <li key={item.label} className="flex items-center justify-between px-2 py-1.5 text-sm text-gray-400">
                  {item.label}
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px]">준비 중</span>
                </li>
              ),
            )}
          </ul>
        </div>
      ))}
      <div className="mt-auto space-y-3">
        <UserBox />
        <ShareButton />
      </div>
    </nav>
  );
}

function CenterMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center">{children}</div>
    </div>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { loading, user, profile, signOut } = useAuth();
  if (loading || !user) return <CenterMessage><p className="text-gray-500">불러오는 중…</p></CenterMessage>;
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
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
      이름과 소속 부서를 설정하면 양식 등록·검색이 편해집니다.{" "}
      <Link href="/settings" className="font-medium underline">내 설정으로 이동</Link>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-gray-200 bg-white lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1 text-gray-600" aria-label="메뉴 열기">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link href="/" className="font-bold text-brand-600">쌤비서 SSAM</Link>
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
