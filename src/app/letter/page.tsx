import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import LetterForm from "@/features/LetterForm";

export const metadata: Metadata = { title: "가정통신문" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="✉️ 가정통신문" desc="행사 안내, 참가자 모집, 신청서, 설문조사를 회신서(절취선)까지 포함해 만듭니다." />
      <LetterForm />
    </div>
  );
}
