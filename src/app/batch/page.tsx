import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import BatchForm from "@/features/BatchForm";

export const metadata: Metadata = { title: "문서 일괄 생성" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="⚡ 문서 일괄 생성" desc="업무 정보를 한 번만 입력하면 기안문·계획서·품의문·메시지·가정통신문을 한꺼번에 만듭니다." />
      <BatchForm />
    </div>
  );
}
