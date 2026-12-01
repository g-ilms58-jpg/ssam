"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import TemplateCard from "@/components/TemplateCard";
import { SmallButton } from "@/components/ui";
import type { Template, TemplateStatus } from "@/lib/types";

const TABS: { key: Exclude<TemplateStatus, "private">; label: string }[] = [
  { key: "pending", label: "승인 대기" },
  { key: "public", label: "공개 중" },
  { key: "rejected", label: "반려" },
];

export default function AdminTemplates() {
  const { supabase } = useAuth();
  const [tab, setTab] = useState<Exclude<TemplateStatus, "private">>("pending");
  const [items, setItems] = useState<Template[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    const { data } = await supabase.from("templates").select("*").eq("status", tab).order("updated_at", { ascending: false });
    setItems((data as Template[]) ?? []);
    const entries = await Promise.all(
      TABS.map(async (t) => {
        const { count } = await supabase.from("templates").select("id", { count: "exact", head: true }).eq("status", t.key);
        return [t.key, count ?? 0] as const;
      }),
    );
    setCounts(Object.fromEntries(entries));
  }, [supabase, tab]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 데이터 불러오기
    load();
  }, [load]);

  const approve = async (t: Template) => {
    const { error } = await supabase.from("templates").update({ status: "public" }).eq("id", t.id);
    if (error) alert(error.message);
    load();
  };
  const reject = async (t: Template) => {
    const reason = prompt("반려 사유를 입력하세요. (등록한 선생님에게 표시됩니다)", "개인정보가 포함되어 있습니다.");
    if (reason === null) return;
    const { error } = await supabase.from("templates").update({ status: "rejected", reject_reason: reason.trim() }).eq("id", t.id);
    if (error) alert(error.message);
    load();
  };
  const remove = async (t: Template) => {
    if (!confirm(`'${t.title}' 양식을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const { error } = await supabase.from("templates").delete().eq("id", t.id);
    if (error) alert(error.message);
    load();
  };

  return (
    <div>
      <div className="mb-5 flex gap-1 rounded-lg bg-gray-100 p-1 text-sm sm:w-fit">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`flex-1 rounded-md px-4 py-1.5 sm:flex-none ${tab === t.key ? "bg-white font-semibold shadow-sm" : "text-gray-600"}`}
          >
            {t.label} {counts[t.key] ? <span className="ml-1 text-xs text-brand-600">{counts[t.key]}</span> : null}
          </button>
        ))}
      </div>

      {items === null ? (
        <p className="text-sm text-gray-400">불러오는 중…</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          해당하는 양식이 없습니다.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <TemplateCard
              key={t.id}
              template={t}
              showStatus
              actions={
                <>
                  {t.status !== "public" && (
                    <SmallButton variant="primary" onClick={() => approve(t)}>승인·공개</SmallButton>
                  )}
                  {t.status !== "rejected" && <SmallButton onClick={() => reject(t)}>반려</SmallButton>}
                  <Link href={`/templates/${t.id}/edit`} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                    수정
                  </Link>
                  <SmallButton variant="danger" onClick={() => remove(t)}>삭제</SmallButton>
                </>
              }
            />
          ))}
        </div>
      )}
      <p className="mt-6 text-xs text-gray-400">
        관리자는 공유 신청된 양식만 볼 수 있으며, 교직원의 개인 문서와 &apos;나만 사용&apos; 양식은 열람할 수 없습니다.
      </p>
    </div>
  );
}
