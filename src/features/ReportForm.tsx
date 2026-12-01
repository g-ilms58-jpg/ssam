"use client";

import { useMemo } from "react";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import { FormLayout } from "@/components/DocFields";
import { RowsEditor, SectionPicker, WhenFields } from "@/components/FormParts";
import ResultPanel from "@/components/ResultPanel";
import { Card, Field, SmallButton, Text, TextArea, inputCls } from "@/components/ui";
import { REPORT_SECTIONS, emptyReport, generateReport, type ReportInput, type ReportSection } from "@/lib/generators/report";
import { useLocalState } from "@/lib/useLocalState";

const LIST_HINT = "한 줄에 하나씩. '-'로 시작하면 하위 항목이 됩니다.";

export default function ReportForm() {
  const [v, setV, resetState] = useLocalState<ReportInput>("ssam:report", emptyReport);
  const { docId, setDocId, source } = useDocLoader("report", setV, emptyReport);
  const set = <K extends keyof ReportInput>(k: K) => (val: ReportInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const on = (s: ReportSection) => v.sections.includes(s);
  const result = useMemo(() => generateReport(v), [v]);
  const reset = () => {
    resetState();
    setDocId(null);
  };

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
            결과보고서의 실적·성과·예산 집행은 <b>실제 운영 결과</b>를 입력해 주세요. 쌤비서는 숫자나 성과를 임의로 만들지 않습니다.
          </div>
          <Card title="기본 정보" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Field label="사업(행사)명" required hint="제목은 '○○ 운영 결과 보고'로 자동 완성됩니다.">
              <Text value={v.subject} onChange={set("subject")} placeholder="예: 2026학년도 과학 체험 캠프" />
            </Field>
            <Field label="넣을 항목">
              <SectionPicker options={REPORT_SECTIONS} value={v.sections} onChange={set("sections")} />
            </Field>
          </Card>

          {(on("운영 목적") || on("운영 개요")) && (
            <Card title="목적·개요">
              {on("운영 목적") && (
                <Field label="운영 목적" hint={LIST_HINT}>
                  <TextArea value={v.purpose} onChange={set("purpose")} />
                </Field>
              )}
              {on("운영 개요") && (
                <>
                  <WhenFields value={v} onChange={(patch) => setV((p) => ({ ...p, ...patch }))} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="장소">
                      <Text value={v.place} onChange={set("place")} />
                    </Field>
                    <Field label="대상">
                      <Text value={v.target} onChange={set("target")} />
                    </Field>
                  </div>
                  <Field label="운영 방법">
                    <Text value={v.method} onChange={set("method")} />
                  </Field>
                </>
              )}
            </Card>
          )}

          {on("세부 운영 내용") && (
            <Card title="세부 운영 내용">
              <TextArea value={v.details} onChange={set("details")} rows={4} placeholder={"사전 안전 교육 (30분)\n모둠별 실험 탐구 4개 주제 운영"} />
              <p className="text-xs text-gray-400">{LIST_HINT}</p>
            </Card>
          )}

          {on("참여 인원 및 실적") && (
            <>
              <RowsEditor
                title="참여 인원"
                hint="계획 인원과 실제 참여 인원을 숫자로 넣으면 합계와 참여율이 계산됩니다."
                columns={[
                  { key: "group", label: "구분", placeholder: "2학년" },
                  { key: "planned", label: "계획(명)", numeric: true, width: "6rem" },
                  { key: "actual", label: "실적(명)", numeric: true, width: "6rem" },
                ]}
                rows={v.participants}
                onChange={set("participants")}
                empty={{ group: "", planned: "", actual: "" }}
              />
              <Card title="주요 실적">
                <TextArea value={v.achievements} onChange={set("achievements")} placeholder={"실험 보고서 28편 제출\n우수 탐구 모둠 3팀 시상"} />
              </Card>
            </>
          )}

          {on("예산 집행 내역") && (
            <RowsEditor
              title="예산 집행 내역"
              columns={[
                { key: "item", label: "항목", placeholder: "실험 키트" },
                { key: "budget", label: "예산액(원)", numeric: true, width: "7.5rem" },
                { key: "spent", label: "집행액(원)", numeric: true, width: "7.5rem" },
                { key: "note", label: "비고", width: "6rem" },
              ]}
              rows={v.spending}
              onChange={set("spending")}
              empty={{ item: "", budget: "", spent: "", note: "" }}
            />
          )}

          {(on("운영 성과") || on("문제점 및 개선 사항") || on("향후 추진 방향")) && (
            <Card title="성과·개선">
              {on("운영 성과") && (
                <Field label="운영 성과" required hint="설문 결과, 학생 반응 등 실제 성과를 적어 주세요.">
                  <TextArea value={v.outcomes} onChange={set("outcomes")} />
                </Field>
              )}
              {on("문제점 및 개선 사항") && (
                <Field label="문제점 및 개선 사항" hint={LIST_HINT}>
                  <TextArea value={v.issues} onChange={set("issues")} />
                </Field>
              )}
              {on("향후 추진 방향") && (
                <Field label="향후 추진 방향" hint={LIST_HINT}>
                  <TextArea value={v.next} onChange={set("next")} />
                </Field>
              )}
            </Card>
          )}

          {on("활동 사진") && (
            <Card title="활동 사진 자리">
              <p className="-mt-2 text-xs text-gray-400">DOCX로 내려받으면 사진을 붙일 칸이 만들어집니다. 사진에 학생 얼굴이 나오면 동의 여부를 확인하세요.</p>
              <Field label="사진 칸 수">
                <select className={inputCls} value={v.photoCount} onChange={(e) => set("photoCount")(Number(e.target.value))}>
                  {[0, 2, 4, 6].map((n) => (
                    <option key={n} value={n}>{n === 0 ? "넣지 않음" : `${n}칸`}</option>
                  ))}
                </select>
              </Field>
              {Array.from({ length: v.photoCount }, (_, n) => (
                <input
                  key={n}
                  className={inputCls}
                  placeholder={`사진 ${n + 1} 설명 (예: 모둠별 실험 장면)`}
                  value={v.photoCaptions[n] ?? ""}
                  onChange={(e) => {
                    const next = [...v.photoCaptions];
                    next[n] = e.target.value;
                    set("photoCaptions")(next);
                  }}
                />
              ))}
            </Card>
          )}
        </>
      }
      result={
        <ResultPanel
          text={result.text}
          blocks={result.blocks}
          warnings={result.warnings}
          filename={result.title || "결과보고서"}
          actions={(shown) => (
            <DocActions docType="report" title={result.title || "결과보고서"} body={shown} content={v} docId={docId} setDocId={setDocId} />
          )}
        />
      }
    />
  );
}
