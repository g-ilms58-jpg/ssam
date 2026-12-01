"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV } from "@/lib/nav";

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

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <Link href="/" onClick={onNavigate} className="block px-2">
        <div className="text-xl font-bold text-brand-600">쌤비서 SSAM</div>
        <div className="text-xs text-gray-500">선생님의 스마트 업무 파트너</div>
      </Link>
      {NAV.map((section) => (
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
      <div className="mt-auto">
        <ShareButton />
      </div>
    </nav>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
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
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
