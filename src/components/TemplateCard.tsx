"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import Modal from "./Modal";
import { useCopy } from "./ResultPanel";
import { formatDateTime } from "@/lib/data";
import { DOC_TYPE_LABEL, DOC_TYPE_PATH, STATUS_LABEL, type Template } from "@/lib/types";

const STATUS_STYLE = {
  private: "bg-gray-100 text-gray-600",
  pending: "bg-amber-100 text-amber-700",
  public: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-600",
};

export function StatusBadge({ status }: { status: Template["status"] }) {
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

/** 양식을 작성 화면으로 불러오기. 작성 화면이 없는 유형은 false */
export function useOpenTemplate() {
  const router = useRouter();
  const { supabase } = useAuth();
  return (t: Template) => {
    const path = DOC_TYPE_PATH[t.doc_type];
    if (!path || !t.content) return false;
    if (t.status === "public") supabase.rpc("increment_template_use", { tid: t.id }).then(() => {});
    router.push(`${path}?template=${t.id}`);
    return true;
  };
}

export function TemplatePreview({
  template: t,
  onClose,
  extraActions,
}: {
  template: Template;
  onClose: () => void;
  extraActions?: React.ReactNode;
}) {
  const open = useOpenTemplate();
  const { copied, copy } = useCopy();
  const canOpen = !!DOC_TYPE_PATH[t.doc_type] && !!t.content;
  return (
    <Modal
      title={t.title}
      onClose={onClose}
      footer={
        <>
          {extraActions}
          <button
            type="button"
            onClick={() => copy("body", t.body)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
          >
            {copied === "body" ? "✓ 복사됨" : "내용 복사"}
          </button>
          {canOpen && (
            <button
              type="button"
              onClick={() => open(t)}
              className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
            >
              작성 화면으로 불러오기
            </button>
          )}
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
        <StatusBadge status={t.status} />
        <span className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-700">{DOC_TYPE_LABEL[t.doc_type]}</span>
        {t.department && <span className="rounded bg-gray-100 px-1.5 py-0.5">{t.department}</span>}
        <span>
          {t.author_name || "작성자"} · v{t.version} · {formatDateTime(t.updated_at)}
        </span>
      </div>
      {t.status === "rejected" && t.reject_reason && (
        <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">반려 사유: {t.reject_reason}</p>
      )}
      {t.description && <p className="mb-3 text-sm text-gray-600">{t.description}</p>}
      <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 font-mono text-[13px] leading-6">{t.body}</pre>
      {t.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {t.tags.map((tag) => (
            <span key={tag} className="text-xs text-brand-600">#{tag}</span>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-gray-400">
        불러온 양식을 수정해도 원본은 바뀌지 않습니다. 필요하면 내 문서함에 저장하거나 개인 양식으로 등록하세요.
      </p>
    </Modal>
  );
}

export default function TemplateCard({
  template: t,
  favorite,
  onToggleFavorite,
  showStatus,
  actions,
}: {
  template: Template;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  showStatus?: boolean;
  actions?: React.ReactNode;
}) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="flex flex-col rounded-2xl border border-gray-200/70 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={() => setPreview(true)} className="text-left font-semibold hover:text-brand-600">
          {t.title}
        </button>
        {onToggleFavorite && (
          <button
            type="button"
            onClick={onToggleFavorite}
            className={`text-xl leading-none ${favorite ? "text-amber-400" : "text-gray-300 hover:text-amber-400"}`}
            aria-label={favorite ? "즐겨찾기 해제" : "즐겨찾기"}
            title={favorite ? "즐겨찾기 해제" : "즐겨찾기"}
          >
            ★
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        {showStatus && <StatusBadge status={t.status} />}
        <span className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-700">{DOC_TYPE_LABEL[t.doc_type]}</span>
        {t.department && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-600">{t.department}</span>}
      </div>
      {t.description && <p className="mt-2 line-clamp-2 text-sm text-gray-500">{t.description}</p>}
      {t.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {t.tags.map((tag) => (
            <span key={tag} className="text-xs text-brand-600">#{tag}</span>
          ))}
        </div>
      )}
      <div className="mt-auto flex items-center justify-between pt-3 text-xs text-gray-400">
        <span>
          {t.author_name || "작성자"} · 사용 {t.use_count}회
        </span>
        <button type="button" onClick={() => setPreview(true)} className="font-medium text-brand-600 hover:underline">
          미리보기
        </button>
      </div>
      {actions && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-gray-100 pt-3">{actions}</div>}
      {preview && <TemplatePreview template={t} onClose={() => setPreview(false)} />}
    </div>
  );
}
