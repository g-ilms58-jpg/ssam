"use client";

import type { Attachment } from "@/lib/korean";
import type { RelatedDoc } from "@/lib/generators/common";
import { Card, DateInput, SmallButton, inputCls } from "./ui";

/** 관련 근거 (문서명·문서번호·시행일자) 여러 개 입력 */
export function RelatedDocsEditor({ value, onChange }: { value: RelatedDoc[]; onChange: (v: RelatedDoc[]) => void }) {
  const update = (i: number, patch: Partial<RelatedDoc>) =>
    onChange(value.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  return (
    <Card
      title="관련 근거"
      action={<SmallButton onClick={() => onChange([...value, { name: "", number: "", date: "" }])}>+ 추가</SmallButton>}
    >
      {value.length === 0 && (
        <p className="text-sm text-gray-400">관련 공문이나 계획이 있으면 추가하세요. 없으면 비워 두셔도 됩니다.</p>
      )}
      {value.map((d, i) => (
        <div key={i} className="grid gap-2 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            className={`${inputCls} sm:col-span-3`}
            placeholder="관련 문서명 (예: 2026학년도 교육과정 운영 계획)"
            value={d.name}
            onChange={(e) => update(i, { name: e.target.value })}
          />
          <input
            className={inputCls}
            placeholder="문서번호 (예: ○○중학교-1234)"
            value={d.number}
            onChange={(e) => update(i, { number: e.target.value })}
          />
          <DateInput value={d.date} onChange={(v) => update(i, { date: v })} />
          <SmallButton variant="danger" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
            삭제
          </SmallButton>
        </div>
      ))}
    </Card>
  );
}

/** 붙임 문서 (파일명·부수) 여러 개 입력 */
export function AttachmentsEditor({ value, onChange }: { value: Attachment[]; onChange: (v: Attachment[]) => void }) {
  const update = (i: number, patch: Partial<Attachment>) =>
    onChange(value.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));
  return (
    <Card title="붙임" action={<SmallButton onClick={() => onChange([...value, { name: "", copies: 1 }])}>+ 추가</SmallButton>}>
      {value.length === 0 && <p className="text-sm text-gray-400">붙임 문서가 없으면 본문 끝에 &quot;끝.&quot;이 붙습니다.</p>}
      {value.map((a, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-5 text-sm text-gray-400">{i + 1}.</span>
          <input
            className={inputCls}
            placeholder="붙임 문서명 (예: 운영 계획서)"
            value={a.name}
            onChange={(e) => update(i, { name: e.target.value })}
          />
          <input
            type="number"
            min={1}
            className={`${inputCls} w-20`}
            value={a.copies}
            onChange={(e) => update(i, { copies: Number(e.target.value) || 1 })}
          />
          <span className="text-sm text-gray-500">부</span>
          <SmallButton variant="danger" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
            삭제
          </SmallButton>
        </div>
      ))}
    </Card>
  );
}

export function FormLayout({ form, result }: { form: React.ReactNode; result: React.ReactNode }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-5">{form}</div>
      <div className="xl:sticky xl:top-6 xl:self-start">{result}</div>
    </div>
  );
}
