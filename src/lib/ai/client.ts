"use client";

import { useCallback, useEffect, useState } from "react";
import type { AiResult, AiTask } from "./schemas";

/** 화면에서 AI 호출 (서버 /api/ai 경유) */
export async function callAi<T extends AiTask["task"]>(req: Extract<AiTask, { task: T }>): Promise<{ result: AiResult[T]; remaining: number }> {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `AI 요청 실패 (${res.status})`);
  return data;
}

export function useAiQuota() {
  const [quota, setQuota] = useState<{ enabled: boolean; limit: number; remaining: number } | null>(null);
  const refresh = useCallback(async () => {
    const res = await fetch("/api/ai");
    if (res.ok) setQuota(await res.json());
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 남은 횟수 불러오기
    refresh();
  }, [refresh]);
  return { quota, refresh };
}

export function todayString() {
  const d = new Date();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} (${days[d.getDay()]})`;
}
