"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 주소의 오류 표시는 마운트 후에만 읽을 수 있음
    if (new URLSearchParams(window.location.search).get("error")) setError("로그인에 실패했습니다. 다시 시도해 주세요.");
  }, []);

  const signIn = async () => {
    setLoading(true);
    setError("");
    const next = new URLSearchParams(window.location.search).get("next") ?? "/";
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setError(`로그인을 시작하지 못했습니다: ${error.message}`);
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-brand-100 via-background to-amber-100 px-4">
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/50 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-brand-200/40 blur-2xl" aria-hidden />
      <div className="relative w-full max-w-sm rounded-3xl border border-white/80 bg-white/90 p-8 text-center shadow-lift backdrop-blur">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-200 to-amber-100 text-4xl" aria-hidden>
          🐣
        </div>
        <div className="mt-4 text-3xl font-extrabold tracking-tight text-gray-900">
          쌤비서 <span className="text-brand-500">SSAM</span>
        </div>
        <p className="mt-2 text-sm text-gray-500">선생님의 업무는 가볍게, 수업은 풍성하게!</p>

        <button
          type="button"
          onClick={signIn}
          disabled={loading}
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-gray-200 bg-white px-4 py-3 font-semibold text-gray-700 shadow-soft transition hover:border-brand-200 hover:shadow-lift disabled:opacity-60"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          {loading ? "Google로 이동 중…" : "Google 계정으로 로그인"}
        </button>

        {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

        <p className="mt-6 text-xs leading-5 text-gray-400">
          학교 교직원만 사용할 수 있습니다.
          <br />
          학교 계정이 아니면 관리자 승인 후 이용할 수 있어요.
        </p>
      </div>
    </div>
  );
}
