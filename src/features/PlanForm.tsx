"use client";

import { useMemo } from "react";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import { FormLayout } from "@/components/DocFields";
import { RowsEditor, SectionPicker, WhenFields } from "@/components/FormParts";
import ResultPanel from "@/components/ResultPanel";
import { Card, Field, SmallButton, Text, TextArea } from "@/components/ui";
import { formatAmount, formatNumber } from "@/lib/korean";
import { PLAN_SECTIONS, emptyPlan, generatePlan, type PlanInput, type PlanSection } from "@/lib/generators/plan";
import { emptyItem, total } from "@/lib/generators/purchase";
import { useLocalState } from "@/lib/useLocalState";

const LIST_HINT = "한 줄에 하나씩. '-'로 시작하면 하위 항목이 됩니다.";

export default function PlanForm() {
  const [v, setV, resetState] = useLocalState<PlanInput>("ssam:plan", emptyPlan);
  const { docId, setDocId, source } = useDocLoader("plan", setV, emptyPlan);
  const set = <K extends keyof PlanInput>(k: K) => (val: PlanInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const on = (s: PlanSection) => v.sections.includes(s);
  const result = useMemo(() => generatePlan(v), [v]);
  const sum = total(v.budget);
  const reset = () => {
    resetState();
    setDocId(null);
  };

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <Card title="기본 정보" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Field label="사업(행사)명" required hint="제목은 '○○ 운영 계획'으로 자동 완성됩니다.">
              <Text value={v.subject} onChange={set("subject")} placeholder="예: 2026학년도 과학 체험 캠프" />
            </Field>
            <Field label="넣을 항목" hint="필요한 항목만 골라 문서를 구성하세요.">
              <SectionPicker options={PLAN_SECTIONS} value={v.sections} onChange={set("sections")} />
            </Field>
          </Card>

          {(on("추진 목적") || on("추진 방침")) && (
            <Card title="목적·방침">
              {on("추진 목적") && (
                <Field label="추진 목적" hint={LIST_HINT}>
                  <TextArea value={v.purpose} onChange={set("purpose")} placeholder={"체험 중심 과학 활동으로 탐구 역량 신장\n과학에 대한 흥미와 관심 고취"} />
                </Field>
              )}
              {on("추진 방침") && (
                <Field label="추진 방침" hint={LIST_HINT}>
                  <TextArea value={v.policy} onChange={set("policy")} placeholder={"학생 참여 중심의 모둠 활동으로 운영\n안전 교육 후 활동 실시"} />
                </Field>
              )}
            </Card>
          )}

          {on("운영 개요") && (
            <Card title="운영 개요">
              <WhenFields value={v} onChange={(patch) => setV((p) => ({ ...p, ...patch }))} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="장소">
                  <Text value={v.place} onChange={set("place")} placeholder="예: 본교 과학실" />
                </Field>
                <Field label="대상">
                  <Text value={v.target} onChange={set("target")} placeholder="예: 2학년 희망 학생 30명" />
                </Field>
              </div>
              <Field label="운영 방법">
                <Text value={v.method} onChange={set("method")} placeholder="예: 모둠별 실험 및 발표" />
              </Field>
            </Card>
          )}

          {on("세부 추진 계획") && (
            <Card title="세부 추진 계획">
              <TextArea value={v.details} onChange={set("details")} rows={4} placeholder={"사전 안전 교육\n모둠별 실험 탐구\n - 화학 반응 실험\n - 물리 탐구\n결과 발표회"} />
              <p className="text-xs text-gray-400">{LIST_HINT}</p>
            </Card>
          )}

          {on("프로그램 일정") && (
            <RowsEditor
              title="프로그램 일정"
              columns={[
                { key: "when", label: "일시", placeholder: "12. 15.(화) 09:00", width: "9rem" },
                { key: "content", label: "내용" },
                { key: "note", label: "비고", width: "7rem" },
              ]}
              rows={v.schedule}
              onChange={set("schedule")}
              empty={{ when: "", content: "", note: "" }}
            />
          )}

          {on("업무 분장") && (
            <RowsEditor
              title="업무 분장"
              hint="학생 이름은 넣지 말고 교직원 직위·담당만 적으세요."
              columns={[
                { key: "name", label: "담당", placeholder: "과학부장", width: "9rem" },
                { key: "role", label: "업무 내용", placeholder: "총괄 기획 및 운영" },
              ]}
              rows={v.roles}
              onChange={set("roles")}
              empty={{ name: "", role: "" }}
            />
          )}

          {on("소요 예산") && (
            <>
              <RowsEditor
                title="소요 예산"
                hint="단가와 수량을 넣으면 금액·합계가 자동 계산됩니다."
                columns={[
                  { key: "name", label: "품목", placeholder: "실험 키트" },
                  { key: "spec", label: "규격", width: "6rem" },
                  { key: "price", label: "단가(원)", numeric: true, width: "7rem" },
                  { key: "qty", label: "수량", numeric: true, width: "4.5rem" },
                  { key: "unit", label: "단위", width: "4rem" },
                ]}
                rows={v.budget}
                onChange={set("budget")}
                empty={{ ...emptyItem }}
              />
              <Card title="예산 합계">
                <div className="flex items-center justify-between rounded-lg bg-brand-50 px-4 py-3">
                  <span className="text-brand-700">총 소요 예산</span>
                  <span className="text-right">
                    <span className="block text-xl font-bold text-brand-700">{formatNumber(sum)}원</span>
                    {sum > 0 && <span className="text-xs text-brand-600">{formatAmount(sum)}</span>}
                  </span>
                </div>
                <Field label="예산 과목">
                  <Text value={v.budgetItem} onChange={set("budgetItem")} placeholder="예: 과학교육 운영 - 일반수용비" />
                </Field>
              </Card>
            </>
          )}

          {(on("안전관리 계획") || on("기대 효과")) && (
            <Card title="안전관리·기대 효과">
              {on("안전관리 계획") && (
                <Field label="안전관리 계획" hint={LIST_HINT}>
                  <TextArea value={v.safety} onChange={set("safety")} placeholder={"활동 전 안전 교육 실시\n실험 시 보안경·장갑 착용\n비상 연락망 구축"} />
                </Field>
              )}
              {on("기대 효과") && (
                <Field label="기대 효과" hint={LIST_HINT}>
                  <TextArea value={v.effects} onChange={set("effects")} placeholder={"과학적 탐구 능력 향상\n협업 능력 신장"} />
                </Field>
              )}
            </Card>
          )}
        </>
      }
      result={
        <ResultPanel
          text={result.text}
          blocks={result.blocks}
          warnings={result.warnings}
          filename={result.title || "운영계획서"}
          actions={(shown) => (
            <DocActions docType="plan" title={result.title || "운영계획서"} body={shown} content={v} docId={docId} setDocId={setDocId} />
          )}
        />
      }
    />
  );
}
