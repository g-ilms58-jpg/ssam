"use client";

import { useEffect, useMemo } from "react";
import { useAuth } from "@/components/AuthProvider";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import ResultPanel from "@/components/ResultPanel";
import { FormLayout } from "@/components/DocFields";
import { Card, Chips, DateInput, Field, SmallButton, Text, TextArea, TimeInput, Toggle } from "@/components/ui";
import {
  LENGTHS,
  MESSAGE_TYPES,
  TARGETS,
  TONES,
  emptyMessage,
  generateMessage,
  type MessageInput,
} from "@/lib/generators/message";
import { useLocalState } from "@/lib/useLocalState";

export default function MessageForm() {
  const { profile } = useAuth();
  const [v, setV, resetState] = useLocalState<MessageInput>("ssam:message", emptyMessage);
  const set = <K extends keyof MessageInput>(k: K) => (val: MessageInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const result = useMemo(() => generateMessage(v), [v]);
  const fileTitle = v.subject.trim() ? `[${v.type}] ${v.subject.trim()}` : "메시지";
  const { docId, setDocId, source } = useDocLoader("message", setV, emptyMessage);
  const defaultTone = (TONES as readonly string[]).includes(profile?.default_tone ?? "")
    ? (profile!.default_tone as MessageInput["tone"])
    : null;

  // 새로 작성할 때는 내 설정의 기본 문체를 사용
  const isBlank = JSON.stringify({ ...v, tone: "" }) === JSON.stringify({ ...emptyMessage, tone: "" });
  useEffect(() => {
    if (defaultTone && isBlank && v.tone !== defaultTone) setV((p) => ({ ...p, tone: defaultTone }));
  }, [defaultTone, isBlank, v.tone, setV]);

  const reset = () => {
    resetState();
    setDocId(null);
  };

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <Card title="보낼 대상과 유형" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Field label="전달 대상">
              <Chips options={TARGETS} value={v.target} onChange={set("target")} />
            </Field>
            <Field label="메시지 유형">
              <Chips options={MESSAGE_TYPES} value={v.type} onChange={set("type")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="문체">
                <Chips options={TONES} value={v.tone} onChange={set("tone")} />
              </Field>
              <Field label="분량">
                <Chips options={LENGTHS} value={v.length} onChange={set("length")} />
              </Field>
            </div>
          </Card>

          <Card title="내용 입력">
            <Field label="제목(주제)" required>
              <Text value={v.subject} onChange={set("subject")} placeholder="예: 2학기 학부모 공개수업" />
            </Field>
            <Field label="핵심 내용" hint="한 줄에 한 문장씩 적으면 그대로 본문에 들어갑니다.">
              <TextArea
                value={v.content}
                onChange={set("content")}
                placeholder="예: 학부모님께 수업을 공개하여 자녀의 학교생활을 함께 살펴보고자 합니다."
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="날짜">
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
            <Field label="장소">
              <Text value={v.place} onChange={set("place")} placeholder="예: 각 학급 교실" />
            </Field>
            <Field label="전달 사항" hint="한 줄에 하나씩 입력하세요.">
              <TextArea value={v.notes} onChange={set("notes")} placeholder={"예: 실내화를 지참해 주세요.\n주차 공간이 협소하니 대중교통을 이용해 주세요."} />
            </Field>
            <Field label="협조 사항" hint="한 줄에 하나씩 입력하세요.">
              <TextArea value={v.cooperation} onChange={set("cooperation")} placeholder="예: 참석 여부를 11. 28.(금)까지 회신해 주세요." />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="문의처">
                <Text value={v.contact} onChange={set("contact")} placeholder="예: 교무실 (내선 123)" />
              </Field>
              <Field label="보내는 사람">
                <Text value={v.sender} onChange={set("sender")} placeholder="예: 교무부장 ○○○" />
              </Field>
            </div>
            <div className="flex flex-wrap gap-5">
              <Toggle checked={v.withTitle} onChange={set("withTitle")} label="제목 넣기" />
              <Toggle checked={v.withEmoji} onChange={set("withEmoji")} label="이모지 사용" />
            </div>
          </Card>
        </>
      }
      result={
        <ResultPanel
          text={result.text}
          warnings={result.warnings}
          filename={fileTitle}
          actions={(shown) => (
            <DocActions docType="message" title={fileTitle} body={shown} content={v} docId={docId} setDocId={setDocId} />
          )}
        />
      }
    />
  );
}
