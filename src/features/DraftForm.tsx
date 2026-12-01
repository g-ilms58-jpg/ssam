"use client";

import { useMemo } from "react";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import ResultPanel from "@/components/ResultPanel";
import { AttachmentsEditor, FormLayout, RelatedDocsEditor } from "@/components/DocFields";
import { Card, Chips, DateInput, Field, SmallButton, Text, TextArea, TimeInput, inputCls } from "@/components/ui";
import { DRAFT_TYPES, EXTRA_PRESETS, emptyDraft, generateDraft, type DraftInput, type DraftType } from "@/lib/generators/draft";
import { formatAmount, formatNumber, toNumber } from "@/lib/korean";
import { useLocalState } from "@/lib/useLocalState";

export default function DraftForm() {
  const [v, setV, resetState] = useLocalState<DraftInput>("ssam:draft", emptyDraft);
  const { docId, setDocId, source } = useDocLoader("draft", setV, emptyDraft);
  const reset = () => {
    resetState();
    setDocId(null);
  };
  const set = <K extends keyof DraftInput>(k: K) => (val: DraftInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const result = useMemo(() => generateDraft(v), [v]);
  const amount = toNumber(v.budgetAmount);

  const changeType = (type: DraftType) =>
    setV((p) => {
      // 세부 항목을 아직 쓰지 않았다면 유형에 맞는 항목으로 바꿔 준다
      const untouched = p.extras.every((x) => !x.value.trim());
      return { ...p, type, extras: untouched ? EXTRA_PRESETS[type].map((label) => ({ label, value: "" })) : p.extras };
    });

  const updateExtra = (i: number, patch: Partial<DraftInput["extras"][number]>) =>
    set("extras")(v.extras.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <Card title="기안 유형" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Chips options={DRAFT_TYPES} value={v.type} onChange={changeType} />
          </Card>

          <Card title="기본 정보">
            <Field label="업무명" required hint="제목은 유형에 맞게 자동으로 만들어집니다. (예: 과학 체험 캠프 → 과학 체험 캠프 실시)">
              <Text value={v.subject} onChange={set("subject")} placeholder="예: 2026학년도 과학 체험 캠프" />
            </Field>
            <Field label="목적">
              <Text value={v.purpose} onChange={set("purpose")} placeholder="예: 체험 중심 과학 활동을 통한 탐구 역량 신장" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="시작일">
                <DateInput value={v.date} onChange={set("date")} />
              </Field>
              <Field label="종료일 (기간일 때)">
                <DateInput value={v.endDate} onChange={set("endDate")} />
              </Field>
              <Field label="시작 시간">
                <TimeInput value={v.startTime} onChange={set("startTime")} />
              </Field>
              <Field label="종료 시간">
                <TimeInput value={v.endTime} onChange={set("endTime")} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="장소">
                <Text value={v.place} onChange={set("place")} placeholder="예: 본교 과학실" />
              </Field>
              <Field label="대상">
                <Text value={v.target} onChange={set("target")} placeholder="예: 2학년 희망 학생 30명" />
              </Field>
            </div>
            <Field label="담당자">
              <Text value={v.manager} onChange={set("manager")} placeholder="예: 과학부 ○○○" />
            </Field>
          </Card>

          <Card
            title="세부 항목"
            action={<SmallButton onClick={() => set("extras")([...v.extras, { label: "", value: "" }])}>+ 추가</SmallButton>}
          >
            {v.extras.length === 0 && (
              <p className="text-sm text-gray-400">주요 내용, 변경 사유 등 추가할 항목이 있으면 넣으세요. 여러 줄로 쓰면 하위 번호가 붙습니다.</p>
            )}
            {v.extras.map((x, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
                <input
                  className={inputCls}
                  placeholder="항목명"
                  value={x.label}
                  onChange={(e) => updateExtra(i, { label: e.target.value })}
                />
                <textarea
                  className={inputCls}
                  rows={Math.max(1, x.value.split("\n").length)}
                  placeholder="내용 (여러 줄 가능)"
                  value={x.value}
                  onChange={(e) => updateExtra(i, { value: e.target.value })}
                />
                <SmallButton variant="danger" onClick={() => set("extras")(v.extras.filter((_, idx) => idx !== i))}>
                  삭제
                </SmallButton>
              </div>
            ))}
          </Card>

          <Card title="예산">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="소요 금액(원)" hint={amount > 0 ? formatAmount(amount) : "예산이 없으면 비워 두세요."}>
                <Text
                  value={amount > 0 ? formatNumber(amount) : v.budgetAmount}
                  onChange={(val) => set("budgetAmount")(val.replace(/[^\d]/g, ""))}
                  placeholder="예: 500000"
                  inputMode="numeric"
                />
              </Field>
              <Field label="예산 과목">
                <Text value={v.budgetItem} onChange={set("budgetItem")} placeholder="예: 과학교육 운영 - 일반수용비" />
              </Field>
            </div>
            <Field label="산출 근거" hint="한 줄에 하나씩. 물품 구입은 '물품 구입 품의' 메뉴에서 자동 계산할 수 있어요.">
              <TextArea
                value={v.budgetBasis}
                onChange={set("budgetBasis")}
                placeholder={"예: 강사비: 250,000원 × 2시간 = 500,000원"}
              />
            </Field>
          </Card>

          <RelatedDocsEditor value={v.related} onChange={set("related")} />
          <AttachmentsEditor value={v.attachments} onChange={set("attachments")} />
        </>
      }
      result={
        <ResultPanel
          title={result.title}
          text={result.text}
          warnings={result.warnings}
          filename={result.title || "내부결재 기안문"}
          actions={(shown) => (
            <DocActions
              docType="draft"
              title={result.title || "내부결재 기안문"}
              body={result.title ? `제목: ${result.title}\n\n${shown}` : shown}
              content={v}
              docId={docId}
              setDocId={setDocId}
            />
          )}
        />
      }
    />
  );
}
