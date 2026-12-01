"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import TemplateCard from "@/components/TemplateCard";
import { callAi } from "@/lib/ai/client";
import type { Template } from "@/lib/types";

/** 하려는 업무를 적으면 공용 양식 중 알맞은 것을 AI가 추천 */
export default function AiRecommend({ favIds, onToggleFavorite }: { favIds: Set<string>; onToggleFavorite: (id: string) => void }) {
  const { supabase } = useAuth();
  const [need, setNeed] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [picks, setPicks] = useState<{ template: Template; reason: string }[] | null>(null);
  const [advice, setAdvice] = useState("");

  const run = async () => {
    setLoading(true);
    setError("");
    setPicks(null);
    try {
      const { result } = await callAi({ task: "recommend", need });
      setAdvice(result.advice);
      if (!result.picks.length) return setPicks([]);
      const { data } = await supabase.from("templates").select("*").in("id", result.picks.map((p) => p.id));
      const byId = new Map(((data as Template[]) ?? []).map((t) => [t.id, t]));
      setPicks(result.picks.filter((p) => byId.has(p.id)).map((p) => ({ template: byId.get(p.id)!, reason: p.reason })));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mb-5 rounded-xl border border-violet-200 bg-violet-50 p-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500"
          placeholder="✨ 어떤 업무를 하시나요? AI가 알맞은 양식을 골라 드려요. (예: 외부 강사를 불러 진로 특강을 하려고 해요)"
          value={need}
          onChange={(e) => setNeed(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && need.trim() && !loading && run()}
        />
        <button
          type="button"
          onClick={run}
          disabled={loading || !need.trim()}
          className="shrink-0 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {loading ? "찾는 중…" : "양식 추천"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {picks && (
        <div className="mt-4">
          {picks.length === 0 ? (
            <p className="text-sm text-violet-900">알맞은 공용 양식을 찾지 못했습니다. {advice}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {picks.map(({ template, reason }) => (
                <div key={template.id}>
                  <p className="mb-1 text-xs text-violet-800">💡 {reason}</p>
                  <TemplateCard template={template} favorite={favIds.has(template.id)} onToggleFavorite={() => onToggleFavorite(template.id)} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
