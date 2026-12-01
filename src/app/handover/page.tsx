import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import Handover from "@/features/Handover";

export const metadata: Metadata = { title: "업무 인수인계" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="🔁 업무 인수인계" desc="부서별로 해마다 반복되는 업무의 시기와 작성 방법을 기록하고 함께 봅니다." />
      <Handover />
    </div>
  );
}
