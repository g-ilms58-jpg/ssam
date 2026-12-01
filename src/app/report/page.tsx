import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import ReportForm from "@/features/ReportForm";

export const metadata: Metadata = { title: "결과보고서" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="📊 결과보고서" desc="실제 운영 결과를 입력하면 참여율·집행률을 계산해 결과보고서를 만듭니다. 활동 사진 칸도 넣을 수 있습니다." />
      <ReportForm />
    </div>
  );
}
