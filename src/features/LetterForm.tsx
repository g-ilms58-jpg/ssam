"use client";

import { useEffect, useMemo } from "react";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import { FormLayout } from "@/components/DocFields";
import { WhenFields } from "@/components/FormParts";
import ResultPanel from "@/components/ResultPanel";
import { Card, Chips, DateInput, Field, SmallButton, Text, TextArea, Toggle } from "@/components/ui";
import { useSchoolName } from "@/lib/data";
import { LETTER_KINDS, NEEDS_REPLY, emptyLetter, generateLetter, todayIso, type LetterInput, type LetterKind } from "@/lib/generators/letter";
import { useLocalState } from "@/lib/useLocalState";

export default function LetterForm() {
  const [v, setV, resetState] = useLocalState<LetterInput>("ssam:letter", emptyLetter);
  const { docId, setDocId, source } = useDocLoader("letter", setV, emptyLetter);
  const school = useSchoolName();
  const set = <K extends keyof LetterInput>(k: K) => (val: LetterInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const result = useMemo(() => generateLetter(v), [v]);
  const reset = () => {
    resetState();
    setDocId(null);
  };

  // 학교 설정의 이름을 기본값으로
  useEffect(() => {
    if (school && !v.schoolName) setV((p) => ({ ...p, schoolName: school }));
  }, [school, v.schoolName, setV]);

  const changeKind = (kind: LetterKind) => setV((p) => ({ ...p, kind, replySlip: NEEDS_REPLY.includes(kind) || p.replySlip && kind !== "교육활동 안내" }));
  const isSurvey = v.kind === "설문조사";

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <Card title="통신문 종류" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Chips options={LETTER_KINDS} value={v.kind} onChange={changeKind} />
          </Card>

          <Card title="기본 정보">
            <Field label="제목" required>
              <Text value={v.title} onChange={set("title")} placeholder={isSurvey ? "예: 2027학년도 방과후학교 수요 조사" : "예: 2학기 학부모 공개수업 안내"} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="학교 이름" hint="관리자 학교 설정 값이 자동으로 들어갑니다.">
                <Text value={v.schoolName} onChange={set("schoolName")} placeholder="○○중학교" />
              </Field>
              <Field label="발행일">
                <DateInput value={v.issueDate || todayIso()} onChange={set("issueDate")} />
              </Field>
            </div>
            <Field label="안내 내용" hint="인사말은 자동으로 들어갑니다. 한 줄에 한 문단씩 적으세요.">
              <TextArea
                value={v.intro}
                onChange={set("intro")}
                rows={4}
                placeholder="학부모님께 자녀의 수업 모습을 공개하여 학교 교육활동에 대한 이해를 돕고자 다음과 같이 공개수업을 실시하오니 많은 참여 바랍니다."
              />
            </Field>
          </Card>

          {!isSurvey && (
            <Card title="세부 사항">
              <WhenFields value={v} onChange={(patch) => setV((p) => ({ ...p, ...patch }))} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="장소">
                  <Text value={v.place} onChange={set("place")} placeholder="예: 각 학급 교실" />
                </Field>
                <Field label="대상">
                  <Text value={v.target} onChange={set("target")} placeholder="예: 전교생 학부모" />
                </Field>
                <Field label="준비물">
                  <Text value={v.supplies} onChange={set("supplies")} placeholder="예: 실내화" />
                </Field>
                <Field label="비용" hint="숫자만 넣으면 '금○원(금○원)'으로 표기">
                  <Text value={v.cost} onChange={set("cost")} placeholder="예: 15000 또는 무료" />
                </Field>
              </div>
            </Card>
          )}

          <Card title={isSurvey ? "설문" : "신청·문의"}>
            {isSurvey && (
              <Field label="설문 문항" required hint="한 줄에 한 문항. 보기가 있으면 '/'로 구분하세요. (예: 희망 강좌는? / 코딩 / 미술)">
                <TextArea value={v.questions} onChange={set("questions")} rows={5} placeholder={"희망하는 강좌는? / 코딩 / 미술 / 체육\n희망 요일은? / 월 / 수 / 금\n건의 사항"} />
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={isSurvey ? "응답 방법" : "신청 방법"}>
                <Text value={v.howTo} onChange={set("howTo")} placeholder="예: 회신서를 담임 선생님께 제출" />
              </Field>
              <Field label={isSurvey ? "회신 기한" : "신청 기한"}>
                <DateInput value={v.deadline} onChange={set("deadline")} />
              </Field>
            </div>
            <Field label="기타 사항" hint="여러 줄이면 하위 번호가 붙습니다.">
              <TextArea value={v.extra} onChange={set("extra")} rows={2} />
            </Field>
            <Field label="문의">
              <Text value={v.contact} onChange={set("contact")} placeholder="예: 교무실 (053-000-0000)" />
            </Field>
            <Toggle checked={v.replySlip} onChange={set("replySlip")} label="절취선 아래 회신서(신청서·설문지) 넣기" />
          </Card>
        </>
      }
      result={
        <ResultPanel
          text={result.text}
          blocks={result.blocks}
          warnings={result.warnings}
          filename={result.title || "가정통신문"}
          actions={(shown) => (
            <DocActions docType="letter" title={result.title || "가정통신문"} body={shown} content={v} docId={docId} setDocId={setDocId} />
          )}
        />
      }
    />
  );
}
