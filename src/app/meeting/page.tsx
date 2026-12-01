import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import MeetingForm from "@/features/MeetingForm";

export const metadata: Metadata = { title: "협의회 문서" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="🤝 협의회 문서" desc="협의회 개최 안내, 회의록, 협의 결과, 업무 분장 문서를 만듭니다." />
      <MeetingForm />
    </div>
  );
}
