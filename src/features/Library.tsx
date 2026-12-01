"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import TemplateCard from "@/components/TemplateCard";
import AiRecommend from "./AiRecommend";
import { inputCls } from "@/components/ui";
import { cleanQuery, useDepartments } from "@/lib/data";
import { DOC_TYPE_LABEL, type DocType, type Template } from "@/lib/types";
import { useFavorites } from "@/lib/useFavorites";

type Sort = "recent" | "popular";

export default function Library() {
  const { supabase } = useAuth();
  const departments = useDepartments();
  const { ids: favIds, toggle } = useFavorites();
  const [q, setQ] = useState("");
  const [docType, setDocType] = useState<DocType | "">("");
  const [dept, setDept] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [items, setItems] = useState<Template[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      let query = supabase.from("templates").select("*").eq("status", "public");
      if (docType) query = query.eq("doc_type", docType);
      if (dept) query = query.eq("department", dept);
      const words = cleanQuery(q).split(/\s+/).filter(Boolean);
      for (const w of words) {
        query = query.or(`title.ilike.*${w}*,description.ilike.*${w}*,body.ilike.*${w}*,tags.cs.{${w}}`);
      }
      query =
        sort === "popular"
          ? query.order("use_count", { ascending: false }).order("updated_at", { ascending: false })
          : query.order("updated_at", { ascending: false });
      const { data, error } = await query.limit(100);
      setError(error ? error.message : "");
      setItems((data as Template[]) ?? []);
    }, 250);
    return () => clearTimeout(timer);
  }, [supabase, q, docType, dept, sort]);

  return (
    <div>
      <AiRecommend favIds={favIds} onToggleFavorite={toggle} />
      <div className="mb-5 grid gap-2 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <input
          className={inputCls}
          placeholder="제목, 내용, 키워드로 검색 (예: 공개수업, 강사 위촉)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className={inputCls} value={docType} onChange={(e) => setDocType(e.target.value as DocType | "")}>
          <option value="">모든 문서 유형</option>
          {(Object.keys(DOC_TYPE_LABEL) as DocType[]).map((k) => (
            <option key={k} value={k}>{DOC_TYPE_LABEL[k]}</option>
          ))}
        </select>
        <select className={inputCls} value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">모든 부서</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>{d.name}</option>
          ))}
        </select>
        <select className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="recent">최신순</option>
          <option value="popular">추천순 (많이 쓴 양식)</option>
        </select>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">목록을 불러오지 못했습니다: {error}</p>}

      {items === null ? (
        <p className="text-sm text-gray-400">불러오는 중…</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {q || docType || dept ? "조건에 맞는 양식이 없습니다." : "아직 공개된 양식이 없습니다."}
          <div className="mt-3">
            <Link href="/templates/new" className="font-medium text-brand-600 hover:underline">
              첫 양식 등록하기 →
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <TemplateCard key={t.id} template={t} favorite={favIds.has(t.id)} onToggleFavorite={() => toggle(t.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
