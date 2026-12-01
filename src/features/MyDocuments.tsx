"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Modal from "@/components/Modal";
import { useCopy } from "@/components/ResultPanel";
import TemplateCard from "@/components/TemplateCard";
import { SmallButton, inputCls } from "@/components/ui";
import { cleanQuery, formatDateTime } from "@/lib/data";
import { DOC_TYPE_LABEL, DOC_TYPE_PATH, type DocumentRow, type Template } from "@/lib/types";

type Tab = "docs" | "templates";

function Documents() {
  const { supabase } = useAuth();
  const router = useRouter();
  const { copied, copy } = useCopy();
  const [items, setItems] = useState<DocumentRow[] | null>(null);
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<DocumentRow | null>(null);

  const load = useCallback(async () => {
    let query = supabase.from("documents").select("*").order("updated_at", { ascending: false });
    const w = cleanQuery(q);
    if (w) query = query.or(`title.ilike.*${w}*,body.ilike.*${w}*`);
    const { data } = await query.limit(200);
    setItems((data as DocumentRow[]) ?? []);
  }, [supabase, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const duplicate = async (d: DocumentRow) => {
    const { error } = await supabase
      .from("documents")
      .insert({ doc_type: d.doc_type, title: `${d.title} (사본)`, body: d.body, content: d.content });
    if (error) alert(`복제하지 못했습니다: ${error.message}`);
    else load();
  };
  const rename = async (d: DocumentRow) => {
    const title = prompt("새 문서 이름", d.title);
    if (!title?.trim()) return;
    await supabase.from("documents").update({ title: title.trim() }).eq("id", d.id);
    load();
  };
  const remove = async (d: DocumentRow) => {
    if (!confirm(`'${d.title || "제목 없음"}' 문서를 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
    await supabase.from("documents").delete().eq("id", d.id);
    load();
  };

  return (
    <div>
      <input className={`${inputCls} mb-4`} placeholder="내 문서 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      {items === null ? (
        <p className="text-sm text-gray-400">불러오는 중…</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {q ? "검색 결과가 없습니다." : "저장한 문서가 없습니다. 작성 화면에서 '문서함에 저장'을 누르면 여기에 모입니다."}
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {items.map((d) => {
            const path = DOC_TYPE_PATH[d.doc_type];
            return (
              <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => setPreview(d)} className="truncate text-left font-medium hover:text-brand-600">
                    {d.title || "제목 없음"}
                  </button>
                  <div className="text-xs text-gray-400">
                    {DOC_TYPE_LABEL[d.doc_type]} · 수정 {formatDateTime(d.updated_at)}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {path && d.content && (
                    <SmallButton variant="primary" onClick={() => router.push(`${path}?doc=${d.id}`)}>이어서 작성</SmallButton>
                  )}
                  <SmallButton onClick={() => duplicate(d)}>복제</SmallButton>
                  <SmallButton onClick={() => rename(d)}>이름 변경</SmallButton>
                  <SmallButton variant="danger" onClick={() => remove(d)}>삭제</SmallButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {preview && (
        <Modal
          title={preview.title || "제목 없음"}
          onClose={() => setPreview(null)}
          footer={
            <button type="button" onClick={() => copy("doc", preview.body)} className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm text-white">
              {copied === "doc" ? "✓ 복사됨" : "내용 복사"}
            </button>
          }
        >
          <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 font-mono text-[13px] leading-6">{preview.body}</pre>
        </Modal>
      )}
    </div>
  );
}

function MyTemplates() {
  const { supabase, user } = useAuth();
  const [items, setItems] = useState<Template[] | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("templates").select("*").eq("owner_id", user.id).order("updated_at", { ascending: false });
    setItems((data as Template[]) ?? []);
  }, [supabase, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 데이터 불러오기
    load();
  }, [load]);

  const setStatus = async (t: Template, status: Template["status"]) => {
    const { error } = await supabase.from("templates").update({ status }).eq("id", t.id);
    if (error) alert(error.message);
    load();
  };
  const remove = async (t: Template) => {
    if (!confirm(`'${t.title}' 양식을 삭제할까요? 즐겨찾기한 다른 선생님 목록에서도 사라지며 되돌릴 수 없습니다.`)) return;
    await supabase.from("templates").delete().eq("id", t.id);
    load();
  };

  if (items === null) return <p className="text-sm text-gray-400">불러오는 중…</p>;
  if (items.length === 0)
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
        등록한 양식이 없습니다.
        <div className="mt-3">
          <Link href="/templates/new" className="font-medium text-brand-600 hover:underline">양식 등록하기 →</Link>
        </div>
      </div>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((t) => (
        <TemplateCard
          key={t.id}
          template={t}
          showStatus
          actions={
            <>
              <Link href={`/templates/${t.id}/edit`} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                수정
              </Link>
              {(t.status === "private" || t.status === "rejected") && (
                <SmallButton onClick={() => setStatus(t, "pending")}>공유 신청</SmallButton>
              )}
              {(t.status === "pending" || t.status === "public") && (
                <SmallButton onClick={() => setStatus(t, "private")}>공유 취소</SmallButton>
              )}
              <SmallButton variant="danger" onClick={() => remove(t)}>삭제</SmallButton>
            </>
          }
        />
      ))}
    </div>
  );
}

export default function MyDocuments() {
  const [tab, setTab] = useState<Tab>("docs");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 주소의 ?tab= 은 마운트 후에만 읽을 수 있음
    if (new URLSearchParams(window.location.search).get("tab") === "templates") setTab("templates");
  }, []);
  return (
    <div>
      <div className="mb-5 flex gap-1 rounded-lg bg-gray-100 p-1 text-sm sm:w-fit">
        {(
          [
            ["docs", "저장한 문서"],
            ["templates", "내가 등록한 양식"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex-1 rounded-md px-4 py-1.5 sm:flex-none ${tab === key ? "bg-white font-semibold shadow-sm" : "text-gray-600"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "docs" ? <Documents /> : <MyTemplates />}
    </div>
  );
}
