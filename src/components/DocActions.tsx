"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";
import { stashTemplateDraft } from "@/lib/data";
import type { DocType } from "@/lib/types";

/**
 * 주소의 ?doc= / ?template= 값으로 작성 화면 입력값을 불러온다.
 * - doc: 내 문서함의 문서 (저장하면 같은 문서를 덮어씀)
 * - template: 공용/개인 양식 (원본은 그대로, 내 화면에서만 수정)
 */
export function useDocLoader<T extends object>(docType: DocType, setValue: (v: T) => void, empty: T) {
  const { supabase } = useAuth();
  const [docId, setDocId] = useState<string | null>(null);
  const [source, setSource] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const doc = params.get("doc");
    const tpl = params.get("template");
    // 문서 일괄 생성 화면에서 넘겨준 입력값
    if (params.get("handoff")) {
      const handed = takeHandoff<T>(docType);
      window.history.replaceState(null, "", window.location.pathname);
      if (!handed) return;
      // 임시 저장값(localStorage) 불러오기가 끝난 뒤에 덮어써야 하므로 한 박자 늦게 적용
      // (개발 모드의 effect 두 번 실행에도 한 번만 적용되도록 정리 함수는 두지 않음)
      setTimeout(() => {
        setValue({ ...empty, ...handed });
        setSource("문서 일괄 생성에서 입력한 정보로 채웠습니다. 나머지 항목을 보완하세요.");
      }, 0);
      return;
    }
    if (!doc && !tpl) return;
    (async () => {
      const { data } = await supabase
        .from(doc ? "documents" : "templates")
        .select("id, title, doc_type, content")
        .eq("id", (doc ?? tpl) as string)
        .maybeSingle();
      if (data?.content && data.doc_type === docType) {
        setValue({ ...empty, ...(data.content as Partial<T>) });
        setDocId(doc ? data.id : null);
        setSource(doc ? `내 문서 「${data.title}」을(를) 불러왔습니다.` : `양식 「${data.title}」을(를) 불러왔습니다. 원본은 바뀌지 않습니다.`);
      } else {
        setSource("불러올 수 없는 문서입니다.");
      }
      window.history.replaceState(null, "", window.location.pathname);
    })();
    // 처음 한 번만 실행
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { docId, setDocId, source };
}

const handoffKey = (docType: DocType) => `ssam:handoff:${docType}`;

/** 다른 화면(일괄 생성 등)에서 작성 화면으로 입력값 넘기기 */
export function stashHandoff(docType: DocType, value: object) {
  try {
    sessionStorage.setItem(handoffKey(docType), JSON.stringify(value));
  } catch {}
}

function takeHandoff<T>(docType: DocType): Partial<T> | null {
  try {
    const raw = sessionStorage.getItem(handoffKey(docType));
    sessionStorage.removeItem(handoffKey(docType));
    return raw ? (JSON.parse(raw) as Partial<T>) : null;
  } catch {
    return null;
  }
}

export function LoadedNotice({ text }: { text: string }) {
  if (!text) return null;
  return <div className="mb-4 rounded-lg bg-brand-50 px-4 py-2 text-sm text-brand-700">{text}</div>;
}

export default function DocActions({
  docType,
  title,
  body,
  content,
  docId,
  setDocId,
}: {
  docType: DocType;
  title: string;
  body: string;
  content: object;
  docId: string | null;
  setDocId: (id: string | null) => void;
}) {
  const { supabase, isAdmin, profile } = useAuth();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const canWrite = isAdmin || profile?.role === "member";

  const save = async (asNew: boolean) => {
    if (!body.trim()) return;
    setSaving(true);
    const row = { doc_type: docType, title: title.trim() || "제목 없음", body, content };
    const res =
      docId && !asNew
        ? await supabase.from("documents").update(row).eq("id", docId).select("id").single()
        : await supabase.from("documents").insert(row).select("id").single();
    setSaving(false);
    if (res.error) return setMsg(`저장 실패: ${res.error.message}`);
    setDocId(res.data.id as string);
    setMsg(docId && !asNew ? "✓ 문서함의 문서를 고쳐 저장했습니다." : "✓ 나의 문서함에 저장했습니다.");
    setTimeout(() => setMsg(""), 3000);
  };

  const registerTemplate = () => {
    stashTemplateDraft({ doc_type: docType, title: title.trim(), body, content: content as Record<string, unknown> });
    router.push("/templates/new");
  };

  if (!canWrite) return null;
  return (
    <div className="mt-4 border-t border-gray-100 pt-4">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={saving || !body.trim()}
          onClick={() => save(false)}
          className="rounded-lg border border-brand-500 px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50 disabled:opacity-50"
        >
          {docId ? "문서함에 덮어쓰기" : "문서함에 저장"}
        </button>
        {docId && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save(true)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            새 문서로 저장
          </button>
        )}
        <button
          type="button"
          disabled={!body.trim()}
          onClick={() => {
            try {
              sessionStorage.setItem("ssam:polish-input", JSON.stringify({ text: body, mode: "AI 검토" }));
            } catch {}
            router.push("/polish");
          }}
          className="rounded-lg border border-violet-300 px-3 py-1.5 text-sm text-violet-700 hover:bg-violet-50 disabled:opacity-50"
        >
          ✨ AI 검토·다듬기
        </button>
        <button
          type="button"
          disabled={!body.trim()}
          onClick={registerTemplate}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          양식으로 등록
        </button>
      </div>
      {msg && <p className="mt-2 text-sm text-gray-600">{msg}</p>}
    </div>
  );
}
