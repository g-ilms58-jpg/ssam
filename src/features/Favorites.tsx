"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import TemplateCard from "@/components/TemplateCard";
import type { Template } from "@/lib/types";
import { useFavorites } from "@/lib/useFavorites";

export default function Favorites() {
  const { supabase } = useAuth();
  const { ids, toggle } = useFavorites();
  const [items, setItems] = useState<Template[] | null>(null);

  useEffect(() => {
    supabase
      .from("favorites")
      .select("created_at, templates(*)")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        // 비공개로 바뀐 양식은 RLS로 빠지므로 null 제거
        const list = (data ?? []).map((r) => r.templates as unknown as Template | null).filter((t): t is Template => !!t);
        setItems(list);
      });
  }, [supabase]);

  if (items === null) return <p className="text-sm text-gray-400">불러오는 중…</p>;
  const shown = items.filter((t) => ids.has(t.id));
  if (shown.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
        즐겨찾기한 양식이 없습니다. 공용 자료실에서 ★을 눌러 추가하세요.
        <div className="mt-3">
          <Link href="/library" className="font-medium text-brand-600 hover:underline">공용 자료실로 가기 →</Link>
        </div>
      </div>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {shown.map((t) => (
        <TemplateCard key={t.id} template={t} favorite onToggleFavorite={() => toggle(t.id)} />
      ))}
    </div>
  );
}
