"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Card, Field, Text, TextArea, inputCls } from "@/components/ui";
import { formatDateTime, takeTemplateDraft, useDepartments } from "@/lib/data";
import { sensitiveWarnings } from "@/lib/generators/common";
import { DOC_TYPE_LABEL, type DocType, type Template } from "@/lib/types";

type Version = { version: number; title: string; changed_at: string };

export default function TemplateEditor({ id }: { id?: string }) {
  const { supabase, profile, isAdmin } = useAuth();
  const router = useRouter();
  const departments = useDepartments();

  const [loaded, setLoaded] = useState(!id);
  const [original, setOriginal] = useState<Template | null>(null);
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState<DocType>("other");
  const [department, setDepartment] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [body, setBody] = useState("");
  const [content, setContent] = useState<Record<string, unknown> | null>(null);
  const [share, setShare] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [versions, setVersions] = useState<Version[]>([]);

  // 새 양식: 작성 화면에서 넘어온 내용 채우기 / 수정: 기존 양식 불러오기
  useEffect(() => {
    if (!id) {
      const draft = takeTemplateDraft();
      if (draft) {
        /* eslint-disable react-hooks/set-state-in-effect -- 넘겨받은 초안으로 한 번만 채움 */
        setTitle(draft.title);
        setDocType(draft.doc_type);
        setBody(draft.body);
        setContent(draft.content);
        /* eslint-enable react-hooks/set-state-in-effect */
      }
      return;
    }
    (async () => {
      const { data, error } = await supabase.from("templates").select("*").eq("id", id).maybeSingle();
      if (error || !data) {
        setError("양식을 찾을 수 없거나 수정 권한이 없습니다.");
        setLoaded(true);
        return;
      }
      const t = data as Template;
      setOriginal(t);
      setTitle(t.title);
      setDocType(t.doc_type);
      setDepartment(t.department);
      setTags(t.tags.join(", "));
      setDescription(t.description);
      setBody(t.body);
      setContent(t.content);
      setShare(t.status === "pending" || t.status === "public");
      setLoaded(true);
      const { data: v } = await supabase
        .from("template_versions")
        .select("version, title, changed_at")
        .eq("template_id", id)
        .order("version", { ascending: false });
      setVersions((v as Version[]) ?? []);
    })();
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 새 양식의 부서 기본값
    if (!id && !department && profile?.department) setDepartment(profile.department);
  }, [id, department, profile]);

  const warnings = sensitiveWarnings(`${body}\n${description}`);
  const canEdit = !original || original.owner_id === profile?.id || isAdmin;
  const isOwner = !original || original.owner_id === profile?.id;

  const save = async () => {
    setError("");
    if (!title.trim()) return setError("양식 제목을 입력하세요.");
    if (!body.trim()) return setError("양식 내용을 입력하세요.");
    if (share && !confirmed) return setError("공유하려면 개인정보가 없음을 확인해 주세요.");
    setSaving(true);
    const row = {
      title: title.trim(),
      doc_type: docType,
      department,
      tags: tags.split(/[,#\s]+/).map((t) => t.trim()).filter(Boolean).slice(0, 10),
      description: description.trim(),
      body,
      content,
    };
    const result = original
      ? await supabase
          .from("templates")
          .update({ ...row, ...(isOwner ? { status: share ? (original.status === "public" ? "public" : "pending") : "private" } : {}) })
          .eq("id", original.id)
      : await supabase.from("templates").insert({ ...row, status: share ? "pending" : "private" });
    setSaving(false);
    if (result.error) return setError(`저장하지 못했습니다: ${result.error.message}`);
    router.push(isOwner ? "/my?tab=templates" : "/admin/templates");
  };

  if (!loaded) return <p className="text-sm text-gray-400">불러오는 중…</p>;
  if (!canEdit) return <p className="text-sm text-red-500">이 양식을 수정할 권한이 없습니다.</p>;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="space-y-5">
        <Card title="양식 정보">
          <Field label="양식 제목" required>
            <Text value={title} onChange={setTitle} placeholder="예: 학부모 공개수업 안내 메시지" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="문서 유형">
              <select className={inputCls} value={docType} onChange={(e) => setDocType(e.target.value as DocType)}>
                {(Object.keys(DOC_TYPE_LABEL) as DocType[]).map((k) => (
                  <option key={k} value={k}>{DOC_TYPE_LABEL[k]}</option>
                ))}
              </select>
            </Field>
            <Field label="부서">
              <select className={inputCls} value={department} onChange={(e) => setDepartment(e.target.value)}>
                <option value="">선택 안 함</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="키워드" hint="쉼표로 구분 (예: 공개수업, 학부모, 2학기)">
            <Text value={tags} onChange={setTags} placeholder="공개수업, 학부모" />
          </Field>
          <Field label="설명" hint="어떤 상황에 쓰는 양식인지, 작성 요령이나 인수인계 메모를 남겨 주세요.">
            <TextArea value={description} onChange={setDescription} rows={2} placeholder="예: 매 학기 공개수업 2주 전에 발송" />
          </Field>
        </Card>

        <Card title="양식 내용">
          <p className="-mt-2 text-xs text-gray-500">
            학생·교직원 이름, 연락처 등은 <b>○○○</b>처럼 바꿔서 등록하세요.
            {content && " 작성 화면의 입력값도 함께 저장되어, 다른 선생님이 불러와 바로 고쳐 쓸 수 있습니다."}
          </p>
          <textarea
            className={`${inputCls} font-mono text-[13px] leading-6`}
            rows={16}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="문서 내용을 붙여넣거나 입력하세요."
          />
        </Card>
      </div>

      <div className="space-y-5 xl:sticky xl:top-6 xl:self-start">
        <Card title="공개 범위">
          {isOwner ? (
            <div className="space-y-2 text-sm">
              <label className="flex cursor-pointer items-start gap-2">
                <input type="radio" checked={!share} onChange={() => setShare(false)} className="mt-1 accent-brand-500" />
                <span>
                  <b>나만 사용</b>
                  <span className="block text-xs text-gray-500">나의 문서함에서만 보입니다.</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="radio" checked={share} onChange={() => setShare(true)} className="mt-1 accent-brand-500" />
                <span>
                  <b>공용 자료실에 공유 신청</b>
                  <span className="block text-xs text-gray-500">관리자 승인 후 모든 교직원에게 공개됩니다.</span>
                </span>
              </label>
            </div>
          ) : (
            <p className="text-sm text-gray-500">관리자 권한으로 수정 중입니다. 공개 상태는 유지됩니다.</p>
          )}
          {original?.status === "public" && isOwner && (
            <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-700">공개 중인 양식의 내용을 바꾸면 다시 승인을 받아야 합니다.</p>
          )}
        </Card>

        {warnings.length > 0 && (
          <ul className="space-y-1 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {warnings.map((w) => (
              <li key={w}>⚠ {w}</li>
            ))}
          </ul>
        )}

        {share && isOwner && (
          <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-gray-200 bg-white p-4 text-sm">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 accent-brand-500" />
            <span>학생·교직원의 이름, 연락처, 주민번호 등 <b>개인정보가 포함되어 있지 않음</b>을 확인했습니다.</span>
          </label>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="w-full rounded-lg bg-brand-500 px-4 py-2.5 font-medium text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {saving ? "저장 중…" : original ? "수정 저장" : share ? "공유 신청" : "내 양식으로 저장"}
        </button>

        {versions.length > 0 && (
          <Card title="변경 이력">
            <ul className="space-y-1 text-xs text-gray-500">
              <li>v{original?.version} · 현재 버전</li>
              {versions.map((v) => (
                <li key={v.version}>
                  v{v.version} · {v.title} · {formatDateTime(v.changed_at)}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
