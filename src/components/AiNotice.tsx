"use client";

import { useAiQuota } from "@/lib/ai/client";

/** AI 사용 안내 + 오늘 남은 횟수 */
export default function AiNotice({ quota }: { quota: ReturnType<typeof useAiQuota>["quota"] }) {
  return (
    <div className="rounded-lg border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">✨ AI 기능</span>
        {quota &&
          (quota.enabled ? (
            <span className="text-xs">오늘 남은 횟수 {quota.remaining} / {quota.limit}회</span>
          ) : (
            <span className="text-xs text-red-600">아직 설정되지 않음 (관리자 문의)</span>
          ))}
      </div>
      <ul className="mt-1 list-inside list-disc text-xs leading-5 text-violet-800">
        <li>입력한 문서는 AI 처리를 위해 외부(Anthropic)로 전송됩니다. 학생 개인정보·민감 정보는 넣지 마세요. (주민번호·전화번호가 보이면 자동으로 막습니다)</li>
        <li>AI 결과는 초안입니다. 날짜·금액·문서번호는 반드시 원문과 대조해 확인하세요.</li>
      </ul>
    </div>
  );
}
