"use client";

import { useState } from "react";
import { callAi, todayString } from "@/lib/ai/client";
import type { AiResult } from "@/lib/ai/schemas";

/** 자연어 설명 → 업무 기본 정보 채우기 (문서 일괄 생성용) */
export default function AiFillBox({ onFill }: { onFill: (r: AiResult["fill"]) => void }) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<string[]>([]);

  const run = async () => {
    setLoading(true);
    setError("");
    setNotes([]);
    try {
      const { result } = await callAi({ task: "fill", prompt, today: todayString() });
      onFill(result);
      setNotes(result.notes);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-xl border border-dashed border-violet-300 bg-violet-50 px-4 py-3 text-left text-sm text-violet-800 hover:bg-violet-100"
      >
        ✨ <b>말로 설명하고 AI로 채우기</b> — 예: &quot;다음 주 화요일 2학년 과학실에서 체험 캠프, 담당은 과학부 김○○&quot;
      </button>
    );

  return (
    <section className="space-y-3 rounded-xl border border-violet-200 bg-violet-50 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-violet-900">✨ 말로 설명하고 AI로 채우기</h2>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-violet-700 hover:underline">닫기</button>
      </div>
      <textarea
        className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500"
        rows={4}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="예: 12월 15일부터 이틀 동안 본교 과학실에서 2학년 희망 학생 30명 대상으로 과학 체험 캠프를 엽니다. 탐구 역량을 키우는 게 목적이고 담당은 과학부 홍길동, 문의는 과학실 내선 123. 기안문이랑 가정통신문, 교직원 메시지가 필요해요."
      />
      <button
        type="button"
        onClick={run}
        disabled={loading || !prompt.trim()}
        className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
      >
        {loading ? "AI가 정리하는 중…" : "아래 칸 채우기"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {notes.length > 0 && (
        <div className="text-sm text-violet-900">
          <div className="font-medium">확인해 주세요</div>
          <ul className="list-inside list-disc text-violet-800">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-violet-700">예산·금액은 AI가 채우지 않습니다. 채워진 값은 꼭 확인하세요. 학생 개인정보는 적지 마세요.</p>
    </section>
  );
}
