import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import PolishForm from "@/features/PolishForm";

export const metadata: Metadata = { title: "문서 다듬기" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader
        title="✨ 문서 다듬기 (AI)"
        desc="맞춤법 검사, 문장 다듬기, 요약, 공문체·개조식 변환, 지난해 문서 재작성, 결재 전 AI 검토를 합니다."
      />
      <PolishForm />
    </div>
  );
}
