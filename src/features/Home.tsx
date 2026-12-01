"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { TONE, findNav, type NavItem } from "@/lib/nav";

const MAIN = ["/message", "/draft", "/purchase", "/plan", "/report", "/letter", "/meeting"].map(findNav);
const SHARE = ["/library", "/my", "/favorites", "/handover"].map(findNav);
const BATCH = findNav("/batch");
const POLISH = findNav("/polish");

const AUTO = [
  ["📅", "날짜만 넣으면 요일 자동 표시"],
  ["💰", "금액 한글 변환 (금150,000원(금일십오만원))"],
  ["🔢", "항목 번호 자동 정렬 (1. → 가. → 1) → 가))"],
  ["📎", "붙임·끝. 자동 작성"],
  ["🔍", "빠진 항목 알려 주기"],
  ["💾", "작성 중 내용 자동 임시 저장"],
];

const SAFE = [
  "학생 개인정보·민감 정보는 입력하지 마세요.",
  "'문서함에 저장'한 문서는 본인만 볼 수 있습니다.",
  "문서번호·예산은 입력한 값만 사용하고 임의로 만들지 않습니다.",
  "생성 문서는 사용 전에 반드시 직접 확인해 주세요.",
  "실제 결재나 메시지 발송은 하지 않습니다.",
];

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "좋은 아침이에요";
  if (h < 14) return "점심 맛있게 드셨나요";
  if (h < 18) return "오후도 힘내세요";
  return "오늘도 수고 많으셨어요";
}

function today() {
  return new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
}

function DocTile({ item }: { item: NavItem }) {
  const tone = TONE[item.tone];
  return (
    <Link
      href={item.href!}
      className={`group flex flex-col rounded-2xl border border-transparent bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift ${tone.ring}`}
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl ${tone.tile}`} aria-hidden>
        {item.icon}
      </span>
      <span className="mt-3 font-semibold text-gray-800">{item.label}</span>
      <span className="mt-1 text-xs leading-5 text-gray-500">{item.desc}</span>
    </Link>
  );
}

function FeatureCard({ item, gradient, cta }: { item: NavItem; gradient: string; cta: string }) {
  return (
    <Link
      href={item.href!}
      className={`group relative flex items-center gap-4 overflow-hidden rounded-3xl p-5 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-6 ${gradient}`}
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-3xl shadow-soft" aria-hidden>
        {item.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold text-gray-900">{item.label}</span>
        <span className="mt-0.5 block text-sm text-gray-600">{item.desc}</span>
      </span>
      <span className="hidden shrink-0 rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-semibold text-gray-800 shadow-soft transition group-hover:bg-white sm:block">
        {cta} →
      </span>
    </Link>
  );
}

export default function Home() {
  const { profile } = useAuth();
  const name = profile?.name ? `${profile.name} 선생님` : "선생님";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
      {/* 인사 */}
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-100 via-orange-50 to-amber-100 px-6 py-8 sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-6 -top-10 h-40 w-40 rounded-full bg-white/40" aria-hidden />
        <div className="pointer-events-none absolute -bottom-12 right-24 h-28 w-28 rounded-full bg-brand-200/40" aria-hidden />
        <span className="pointer-events-none absolute bottom-4 right-6 hidden text-7xl sm:block" aria-hidden>🐣</span>
        <p className="text-sm font-medium text-brand-700">{today()}</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
          {name}, {greeting()} <span aria-hidden>👋</span>
        </h1>
        <p className="mt-2 text-gray-600">선생님의 업무는 가볍게, 수업은 풍성하게! 오늘은 어떤 문서를 만들어 볼까요?</p>
      </section>

      {/* 대표 기능 */}
      <div className="mb-10 grid gap-4 lg:grid-cols-2">
        <FeatureCard item={BATCH} gradient="bg-gradient-to-br from-amber-100 to-amber-50" cta="한 번에 만들기" />
        <FeatureCard item={POLISH} gradient="bg-gradient-to-br from-violet-100 to-sky-50" cta="AI로 다듬기" />
      </div>

      {/* 문서 작성 */}
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-gray-900">
        <span aria-hidden>✏️</span> 문서 작성
      </h2>
      <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {MAIN.map((item) => (
          <DocTile key={item.href} item={item} />
        ))}
      </div>

      {/* 함께 쓰기 */}
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-gray-900">
        <span aria-hidden>🤗</span> 함께 쓰고 모아 두기
      </h2>
      <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SHARE.map((item) => {
          const tone = TONE[item.tone];
          return (
            <Link
              key={item.href}
              href={item.href!}
              className={`flex items-center gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:shadow-soft ${tone.soft}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl" aria-hidden>
                {item.icon}
              </span>
              <span className="min-w-0">
                <span className={`block font-semibold ${tone.text}`}>{item.label}</span>
                <span className="block truncate text-xs text-gray-500">{item.desc}</span>
              </span>
            </Link>
          );
        })}
      </div>

      {/* 안내 */}
      <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
        <section className="rounded-3xl bg-white p-6 shadow-soft">
          <h2 className="mb-4 font-bold text-gray-900">쌤비서가 알아서 처리해요</h2>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {AUTO.map(([icon, text]) => (
              <li key={text} className="flex items-start gap-2.5 rounded-xl bg-gray-50 px-3 py-2.5 text-sm text-gray-700">
                <span aria-hidden>{icon}</span>
                {text}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-3xl bg-emerald-50 p-6">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-emerald-900">
            <span aria-hidden>🛡️</span> 안전하게 사용해요
          </h2>
          <ul className="space-y-2 text-sm text-emerald-900/80">
            {SAFE.map((s) => (
              <li key={s} className="flex gap-2">
                <span className="text-emerald-500" aria-hidden>•</span>
                {s}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
