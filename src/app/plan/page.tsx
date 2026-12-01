import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import PlanForm from "@/features/PlanForm";

export const metadata: Metadata = { title: "운영계획서" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="📋 운영계획서" desc="필요한 항목만 골라 운영계획서를 만듭니다. 일정·업무 분장·예산은 표로 정리되어 DOCX로 내려받을 수 있습니다." />
      <PlanForm />
    </div>
  );
}
