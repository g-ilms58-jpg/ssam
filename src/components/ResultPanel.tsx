"use client";

import { useState } from "react";
import { textToBlocks, type Block } from "@/lib/doc/blocks";
import { downloadDocx } from "@/lib/doc/docx";

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
  };
  return { copied, copy };
}

export function downloadTxt(filename: string, text: string) {
  // BOM을 붙여 메모장·한글에서 글자가 깨지지 않도록 함
  const blob = new Blob(["﻿" + text.replace(/\n/g, "\r\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename.replace(/[\\/:*?"<>|]/g, "_") || "문서"}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * 생성 결과 패널: 직접 수정 · 복사 · TXT 다운로드 · 누락 항목 경고
 * 사용자가 수정하면 그 내용을 유지하고, '입력값으로 다시 만들기'로 되돌릴 수 있다.
 */
export default function ResultPanel({
  title,
  text,
  warnings,
  filename,
  extra,
  actions,
  blocks,
}: {
  title?: string;
  text: string;
  warnings: string[];
  filename: string;
  extra?: React.ReactNode;
  /** 표·사진 자리 등이 있는 문서의 구조 (DOCX용). 없으면 텍스트에서 만든다 */
  blocks?: Block[];
  /** 화면에 보이는(직접 수정 반영된) 본문을 받아 저장 버튼 등을 그린다 */
  actions?: (shownText: string) => React.ReactNode;
}) {
  const [edited, setEdited] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const { copied, copy } = useCopy();

  const saveDocx = async () => {
    setMaking(true);
    try {
      // 직접 수정했으면 수정한 텍스트 기준으로 만든다
      await downloadDocx(filename, edited === null && blocks ? blocks : textToBlocks(fullText));
    } catch (e) {
      alert(`DOCX 파일을 만들지 못했습니다: ${(e as Error).message}`);
    } finally {
      setMaking(false);
    }
  };

  // 직접 수정하지 않았으면 입력값이 바뀔 때마다 결과가 바로 갱신된다
  const shown = edited ?? text;
  const isStale = edited !== null && edited !== text;
  const fullText = title ? `제목: ${title}\n\n${shown}` : shown;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">생성 결과</h2>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => copy("all", fullText)}
            className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600"
          >
            {copied === "all" ? "✓ 복사됨" : "전체 복사"}
          </button>
          <button
            type="button"
            onClick={() => downloadTxt(filename, fullText)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            TXT
          </button>
          <button
            type="button"
            onClick={saveDocx}
            disabled={making}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {making ? "만드는 중…" : "DOCX(한글·워드)"}
          </button>
        </div>
      </div>

      {title !== undefined && (
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
            <span>제목</span>
            {title && (
              <button type="button" className="text-brand-600 hover:underline" onClick={() => copy("title", title)}>
                {copied === "title" ? "✓ 복사됨" : "제목만 복사"}
              </button>
            )}
          </div>
          <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm font-semibold">{title || "—"}</div>
        </div>
      )}

      <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
        <span>본문 {edited !== null && <span className="text-amber-600">(직접 수정함)</span>}</span>
        <button type="button" className="text-brand-600 hover:underline" onClick={() => copy("body", shown)}>
          {copied === "body" ? "✓ 복사됨" : "본문만 복사"}
        </button>
      </div>
      <textarea
        value={shown}
        onChange={(e) => setEdited(e.target.value)}
        rows={Math.min(28, Math.max(10, shown.split("\n").length + 2))}
        className="w-full rounded-lg border border-gray-200 bg-gray-50 p-3 font-mono text-[13px] leading-6 outline-none focus:border-brand-500 focus:bg-white"
        spellCheck={false}
      />
      {isStale && (
        <button
          type="button"
          onClick={() => setEdited(null)}
          className="mt-2 text-sm text-brand-600 hover:underline"
        >
          ↺ 입력값으로 다시 만들기 (직접 수정한 내용은 사라집니다)
        </button>
      )}

      {extra}
      {actions?.(shown)}

      {warnings.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {warnings.map((w) => (
            <li key={w}>⚠ {w}</li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-gray-400">
        생성된 문서는 사용 전에 반드시 내용을 확인하세요. 문서번호·예산 등은 입력한 값만 사용하며 임의로 만들지 않습니다.
      </p>
    </section>
  );
}
