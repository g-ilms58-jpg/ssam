"use client";

import { useMemo } from "react";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import { FormLayout } from "@/components/DocFields";
import { RowsEditor, WhenFields } from "@/components/FormParts";
import ResultPanel from "@/components/ResultPanel";
import { Card, Chips, DateInput, Field, SmallButton, Text, TextArea, inputCls } from "@/components/ui";
import { MEETING_KINDS, emptyMeeting, generateMeeting, type MeetingInput } from "@/lib/generators/meeting";
import { useLocalState } from "@/lib/useLocalState";

export default function MeetingForm() {
  const [v, setV, resetState] = useLocalState<MeetingInput>("ssam:meeting", emptyMeeting);
  const { docId, setDocId, source } = useDocLoader("meeting", setV, emptyMeeting);
  const set = <K extends keyof MeetingInput>(k: K) => (val: MeetingInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const result = useMemo(() => generateMeeting(v), [v]);
  const reset = () => {
    resetState();
    setDocId(null);
  };
  const isDuty = v.kind === "업무 분장";
  const showDiscussion = v.kind === "회의록" || v.kind === "협의 결과";

  const updateAgenda = (i: number, patch: Partial<MeetingInput["agendas"][number]>) =>
    set("agendas")(v.agendas.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <Card title="문서 종류" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Chips options={MEETING_KINDS} value={v.kind} onChange={set("kind")} />
          </Card>

          <Card title="기본 정보">
            <Field label={isDuty ? "부서·업무명" : "협의회(회의) 이름"} required>
              <Text value={v.name} onChange={set("name")} placeholder={isDuty ? "예: 2027학년도 과학부" : "예: 12월 과학과 교과협의회"} />
            </Field>
            {!isDuty && (
              <>
                <WhenFields value={v} withEnd={false} onChange={(patch) => setV((p) => ({ ...p, ...patch }))} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="장소">
                    <Text value={v.place} onChange={set("place")} placeholder="예: 교무실" />
                  </Field>
                  <Field label={v.kind === "협의회 개최" ? "참석 대상" : "참석자"}>
                    <Text value={v.attendees} onChange={set("attendees")} placeholder="예: 과학과 교사 4명" />
                  </Field>
                </div>
              </>
            )}
            {v.kind === "회의록" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="진행">
                  <Text value={v.chair} onChange={set("chair")} placeholder="예: 과학부장" />
                </Field>
                <Field label="기록">
                  <Text value={v.recorder} onChange={set("recorder")} />
                </Field>
              </div>
            )}
          </Card>

          {!isDuty && (
            <Card
              title="안건"
              action={<SmallButton onClick={() => set("agendas")([...v.agendas, { title: "", discussion: "", decision: "" }])}>+ 안건 추가</SmallButton>}
            >
              {v.agendas.map((a, i) => (
                <div key={i} className="space-y-2 rounded-lg bg-gray-50 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-500">안건 {i + 1}</span>
                    <input className={inputCls} placeholder="안건 제목" value={a.title} onChange={(e) => updateAgenda(i, { title: e.target.value })} />
                    {v.agendas.length > 1 && (
                      <SmallButton variant="danger" onClick={() => set("agendas")(v.agendas.filter((_, idx) => idx !== i))}>
                        삭제
                      </SmallButton>
                    )}
                  </div>
                  {showDiscussion && (
                    <>
                      {v.kind === "회의록" && (
                        <textarea
                          className={inputCls}
                          rows={2}
                          placeholder="논의 내용 (한 줄에 하나씩)"
                          value={a.discussion}
                          onChange={(e) => updateAgenda(i, { discussion: e.target.value })}
                        />
                      )}
                      <textarea
                        className={inputCls}
                        rows={2}
                        placeholder="결정 사항 (한 줄에 하나씩, '-'로 시작하면 하위 항목)"
                        value={a.decision}
                        onChange={(e) => updateAgenda(i, { decision: e.target.value })}
                      />
                    </>
                  )}
                </div>
              ))}
            </Card>
          )}

          {v.kind === "협의회 개최" && (
            <Card title="준비 및 협조 사항">
              <TextArea value={v.prepare} onChange={set("prepare")} placeholder={"2학기 평가 결과 자료 지참\n개인 의견 미리 정리"} />
            </Card>
          )}
          {showDiscussion && (
            <Card title="향후 계획">
              <TextArea value={v.followUp} onChange={set("followUp")} placeholder="수정된 채점 기준표 12. 10.까지 공유" />
            </Card>
          )}

          {isDuty && (
            <>
              <Card title="기준일">
                <DateInput value={v.date} onChange={set("date")} />
              </Card>
              <RowsEditor
                title="업무 분장표"
                columns={[
                  { key: "name", label: "담당자", placeholder: "과학부장", width: "8rem" },
                  { key: "duty", label: "업무 내용", placeholder: "부서 업무 총괄, 과학 행사", multiline: true },
                  { key: "note", label: "비고", width: "6rem" },
                ]}
                rows={v.duties}
                onChange={set("duties")}
                empty={{ name: "", duty: "", note: "" }}
              />
            </>
          )}
        </>
      }
      result={
        <ResultPanel
          text={result.text}
          blocks={result.blocks}
          warnings={result.warnings}
          filename={result.title || "협의회 문서"}
          actions={(shown) => (
            <DocActions docType="meeting" title={result.title || "협의회 문서"} body={shown} content={v} docId={docId} setDocId={setDocId} />
          )}
        />
      }
    />
  );
}
