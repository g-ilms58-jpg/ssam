import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import DraftForm from "@/features/DraftForm";

export const metadata: Metadata = { title: "내부결재 기안" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader
        title="📝 내부결재 기안"
        desc="업무 정보를 입력하면 관련 근거 · 본문 · 세부 항목 · 붙임 · 끝. 형식의 기안문이 자동으로 완성됩니다."
      />
      <DraftForm />
    </div>
  );
}
