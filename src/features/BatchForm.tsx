"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { stashHandoff } from "@/components/DocActions";
import { FormLayout } from "@/components/DocFields";
import AiFillBox from "./AiFillBox";
import { WhenFields } from "@/components/FormParts";
import ResultPanel from "@/components/ResultPanel";
import { Card, Field, SmallButton, Text, TextArea } from "@/components/ui";
import { useSchoolName } from "@/lib/data";
import { OUTPUTS, batchWarnings, emptyBatch, generateBatch, toReport, type BatchInput, type OutputKey } from "@/lib/generators/batch";
import { formatAmount, formatNumber, toNumber } from "@/lib/korean";
import { DOC_TYPE_PATH } from "@/lib/types";
import { useLocalState } from "@/lib/useLocalState";

export default function BatchForm() {
  const router = useRouter();
  const school = useSchoolName();
  const [v, setV, reset] = useLocalState<BatchInput>("ssam:batch", emptyBatch);
  const set = <K extends keyof BatchInput>(k: K) => (val: BatchInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const results = useMemo(() => generateBatch(v), [v]);
  const [active, setActive] = useState<OutputKey | null>(null);
  const current = results.find((r) => r.key === active) ?? results[0];
  const amount = toNumber(v.budgetAmount);
  const baseWarnings = batchWarnings(v);

  useEffect(() => {
    if (school && !v.schoolName) setV((p) => ({ ...p, schoolName: school }));
  }, [school, v.schoolName, setV]);

  const toggleOutput = (k: OutputKey) =>
    set("outputs")(v.outputs.includes(k) ? v.outputs.filter((x) => x !== k) : OUTPUTS.map((o) => o.key).filter((x) => x === k || v.outputs.includes(x)));

  const openEditor = (docType: Parameters<typeof stashHandoff>[0], input: object) => {
    stashHandoff(docType, input);
    router.push(`${DOC_TYPE_PATH[docType]}?handoff=1`);
  };

  return (
    <FormLayout
      form={
        <>
          <AiFillBox
            onFill={(r) =>
              setV((p) => {
                // AI가 찾은 값만 채우고, 빈 값은 기존 입력을 유지
                const pick = (k: keyof typeof r & keyof BatchInput) => ((r[k] as string)?.trim() ? (r[k] as string).trim() : (p[k] as string));
                return {
                  ...p,
                  subject: pick("subject"),
                  purpose: pick("purpose"),
                  date: /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : p.date,
                  endDate: /^\d{4}-\d{2}-\d{2}$/.test(r.endDate) ? r.endDate : p.endDate,
                  startTime: /^\d{2}:\d{2}$/.test(r.startTime) ? r.startTime : p.startTime,
                  endTime: /^\d{2}:\d{2}$/.test(r.endTime) ? r.endTime : p.endTime,
                  place: pick("place"),
                  target: pick("target"),
                  manager: pick("manager"),
                  contact: pick("contact"),
                  outputs: r.outputs.length ? OUTPUTS.map((o) => o.key).filter((k) => r.outputs.includes(k)) : p.outputs,
                };
              })
            }
          />
          <Card title="① 업무 기본 정보" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Field label="업무명" required>
              <Text value={v.subject} onChange={set("subject")} placeholder="예: 2026학년도 과학 체험 캠프" />
            </Field>
            <Field label="목적" required>
              <Text value={v.purpose} onChange={set("purpose")} placeholder="예: 체험 중심 과학 활동을 통한 탐구 역량 신장" />
            </Field>
            <WhenFields value={v} onChange={(patch) => setV((p) => ({ ...p, ...patch }))} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="장소">
                <Text value={v.place} onChange={set("place")} placeholder="예: 본교 과학실" />
              </Field>
              <Field label="대상">
                <Text value={v.target} onChange={set("target")} placeholder="예: 2학년 희망 학생 30명" />
              </Field>
              <Field label="담당자">
                <Text value={v.manager} onChange={set("manager")} placeholder="예: 과학부 ○○○" />
              </Field>
              <Field label="문의처">
                <Text value={v.contact} onChange={set("contact")} placeholder="예: 과학실 (내선 123)" />
              </Field>
            </div>
          </Card>

          <Card title="② 예산 (있을 때만)">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="소요 금액(원)" hint={amount > 0 ? formatAmount(amount) : undefined}>
                <Text
                  value={amount > 0 ? formatNumber(amount) : v.budgetAmount}
                  onChange={(val) => set("budgetAmount")(val.replace(/[^\d]/g, ""))}
                  inputMode="numeric"
                  placeholder="예: 500000"
                />
              </Field>
              <Field label="예산 과목">
                <Text value={v.budgetItem} onChange={set("budgetItem")} />
              </Field>
            </div>
            <Field label="산출 근거" hint="한 줄에 하나씩">
              <TextArea value={v.budgetBasis} onChange={set("budgetBasis")} rows={2} placeholder="실험 키트: 15,000원 × 30개 = 450,000원" />
            </Field>
          </Card>

          <Card title="③ 만들 문서">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {OUTPUTS.map((o) => (
                <label
                  key={o.key}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    v.outputs.includes(o.key) ? "border-brand-500 bg-brand-50 text-brand-700" : "border-gray-200 text-gray-500"
                  }`}
                >
                  <input type="checkbox" className="accent-brand-500" checked={v.outputs.includes(o.key)} onChange={() => toggleOutput(o.key)} />
                  {o.label}
                </label>
              ))}
            </div>
            {baseWarnings.length > 0 && (
              <ul className="space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                {baseWarnings.map((w) => (
                  <li key={w}>⚠ {w}</li>
                ))}
              </ul>
            )}
          </Card>

          <div className="rounded-xl border border-dashed border-brand-500 bg-white p-5">
            <div className="font-semibold">④ 행사가 끝났나요?</div>
            <p className="mt-1 text-sm text-gray-500">위 정보를 그대로 가져가 결과보고서를 작성합니다. 실적과 성과는 실제 결과를 입력하세요.</p>
            <button
              type="button"
              onClick={() => openEditor("report", toReport(v))}
              disabled={!v.subject.trim()}
              className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
            >
              결과보고서 작성하기 →
            </button>
          </div>
        </>
      }
      result={
        results.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">만들 문서를 고르세요.</div>
        ) : (
          <div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {results.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setActive(r.key)}
                  className={`rounded-full px-3 py-1 text-sm ${
                    r.key === current.key ? "bg-brand-500 text-white" : "border border-gray-300 bg-white text-gray-700 hover:border-brand-500"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <ResultPanel
              key={current.key}
              text={current.text}
              blocks={current.blocks}
              warnings={current.warnings}
              filename={current.title || current.label}
              actions={() => (
                <div className="mt-4 border-t border-gray-100 pt-4">
                  <button
                    type="button"
                    onClick={() => openEditor(current.docType, current.input)}
                    className="rounded-lg border border-brand-500 px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50"
                  >
                    {current.label} 편집 화면에서 이어서 작성 →
                  </button>
                  <p className="mt-2 text-xs text-gray-400">편집 화면에서 세부 항목을 채우고 문서함에 저장하거나 양식으로 등록할 수 있습니다.</p>
                </div>
              )}
            />
          </div>
        )
      }
    />
  );
}
