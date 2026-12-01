"use client";

import { useEffect, useState } from "react";
import AiNotice from "@/components/AiNotice";
import { FormLayout } from "@/components/DocFields";
import ResultPanel, { useCopy } from "@/components/ResultPanel";
import { Card, Chips, Field, TextArea } from "@/components/ui";
import { callAi, useAiQuota } from "@/lib/ai/client";
import { MAX_INPUT_CHARS, POLISH_MODES, type AiResult, type PolishMode } from "@/lib/ai/schemas";
import { useLocalState } from "@/lib/useLocalState";

const MODES = [...POLISH_MODES, "지난해 → 올해", "AI 검토", "제목 추천"] as const;
type Mode = (typeof MODES)[number];

const MODE_DESC: Record<Mode, string> = {
  "맞춤법 검사": "맞춤법·띄어쓰기만 바로잡습니다.",
  "문장 다듬기": "어색하거나 중복된 표현을 자연스럽게 고칩니다.",
  요약: "핵심(대상·일시·장소·할 일·기한) 중심으로 줄입니다.",
  공문체로: "학교 공문서 문체로 바꿉니다.",
  개조식으로: "1. 가. 1) 항목과 명사형 종결로 바꿉니다.",
  정중하게: "받는 사람에게 정중한 문체로 바꿉니다.",
  "지난해 → 올해": "작년 문서를 올해 정보로 고쳐 씁니다. 바뀐 내용을 함께 적어 주세요.",
  "AI 검토": "결재 전 누락·날짜/요일·금액·번호 체계 오류를 찾아 줍니다.",
  "제목 추천": "내용에 맞는 문서 제목 후보를 제안합니다.",
};

type Output =
  | { kind: "text"; text: string; notes: string[]; notesTitle: string }
  | { kind: "review"; data: AiResult["review"] }
  | { kind: "titles"; titles: string[] };

// 작성 화면(DocActions)에서 넘겨주는 키와 같아야 함
const POLISH_STASH_KEY = "ssam:polish-input";

export default function PolishForm() {
  const [input, setInput] = useLocalState("ssam:polish", { text: "", changes: "", mode: "문장 다듬기" as Mode });
  const [output, setOutput] = useState<Output | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { quota, refresh } = useAiQuota();
  const { copied, copy } = useCopy();

  // 작성 화면에서 'AI 검토·다듬기'로 넘어온 문서
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(POLISH_STASH_KEY);
      if (!raw) return;
      sessionStorage.removeItem(POLISH_STASH_KEY);
      const { text, mode } = JSON.parse(raw) as { text: string; mode?: Mode };
      setTimeout(() => setInput((p) => ({ ...p, text, mode: mode ?? "AI 검토" })), 0);
    } catch {}
  }, [setInput]);

  const run = async () => {
    setError("");
    setOutput(null);
    setLoading(true);
    try {
      const { text, changes, mode } = input;
      if (mode === "지난해 → 올해") {
        const { result } = await callAi({ task: "rewrite", text, changes });
        setOutput({ kind: "text", text: result.result, notes: result.checkItems, notesTitle: "꼭 확인할 부분" });
      } else if (mode === "AI 검토") {
        const { result } = await callAi({ task: "review", text });
        setOutput({ kind: "review", data: result });
      } else if (mode === "제목 추천") {
        const { result } = await callAi({ task: "titles", text });
        setOutput({ kind: "titles", titles: result.titles });
      } else {
        const { result } = await callAi({ task: "polish", mode: mode as PolishMode, text });
        setOutput({ kind: "text", text: result.result, notes: result.changes, notesTitle: "바꾼 부분" });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      refresh();
    }
  };

  const LEVEL_STYLE = { 오류: "bg-red-100 text-red-700", 주의: "bg-amber-100 text-amber-700", 제안: "bg-blue-100 text-blue-700" };

  return (
    <FormLayout
      form={
        <>
          <AiNotice quota={quota} />
          <Card title="무엇을 할까요?">
            <Chips options={MODES} value={input.mode} onChange={(mode) => setInput((p) => ({ ...p, mode }))} />
            <p className="text-sm text-gray-500">{MODE_DESC[input.mode]}</p>
          </Card>
          <Card title={input.mode === "지난해 → 올해" ? "지난해 문서" : "문서 내용"}>
            <TextArea value={input.text} onChange={(text) => setInput((p) => ({ ...p, text }))} rows={14} placeholder="문서를 붙여넣으세요." />
            <div className="text-right text-xs text-gray-400">
              {input.text.length.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}자
            </div>
            {input.mode === "지난해 → 올해" && (
              <Field label="올해 바뀐 내용" hint="예: 2027. 4. 21.(수)로 변경, 대상 2학년 전체, 장소 강당, 예산 60만 원">
                <TextArea value={input.changes} onChange={(changes) => setInput((p) => ({ ...p, changes }))} rows={4} />
              </Field>
            )}
            <button
              type="button"
              onClick={run}
              disabled={loading || !input.text.trim() || input.text.length > MAX_INPUT_CHARS || quota?.enabled === false}
              className="w-full rounded-lg bg-violet-600 px-4 py-2.5 font-medium text-white hover:bg-violet-700 disabled:opacity-50"
            >
              {loading ? "AI가 작업하는 중… (10~30초)" : `✨ ${input.mode}`}
            </button>
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
          </Card>
        </>
      }
      result={
        !output ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            {loading ? "AI가 문서를 살펴보고 있습니다…" : "왼쪽에 문서를 넣고 실행하면 결과가 여기에 나옵니다."}
          </div>
        ) : output.kind === "text" ? (
          <ResultPanel
            key={output.text}
            text={output.text}
            warnings={[]}
            filename={`AI_${input.mode}`}
            extra={
              output.notes.length > 0 && (
                <div className="mt-4 rounded-lg bg-violet-50 p-3 text-sm">
                  <div className="mb-1 font-medium text-violet-900">{output.notesTitle}</div>
                  <ul className="list-inside list-disc space-y-0.5 text-violet-800">
                    {output.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </div>
              )
            }
          />
        ) : output.kind === "review" ? (
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-2 font-semibold">AI 검토 결과</h2>
            <p className="mb-4 text-sm text-gray-600">{output.data.summary}</p>
            {output.data.issues.length === 0 ? (
              <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">눈에 띄는 문제를 찾지 못했습니다. 그래도 최종 확인은 직접 해 주세요.</p>
            ) : (
              <ul className="space-y-3">
                {output.data.issues.map((it, i) => (
                  <li key={i} className="rounded-lg border border-gray-100 p-3 text-sm">
                    <div className="mb-1 flex items-center gap-2">
                      <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${LEVEL_STYLE[it.level]}`}>{it.level}</span>
                      <span className="truncate text-xs text-gray-400">“{it.where}”</span>
                    </div>
                    <div className="text-gray-800">{it.problem}</div>
                    <div className="mt-1 text-gray-500">→ {it.suggestion}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 font-semibold">제목 후보</h2>
            <ul className="space-y-2">
              {output.titles.map((t) => (
                <li key={t} className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm">
                  {t}
                  <button type="button" onClick={() => copy(t, t)} className="shrink-0 text-xs text-brand-600 hover:underline">
                    {copied === t ? "✓ 복사됨" : "복사"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      }
    />
  );
}
