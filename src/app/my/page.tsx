import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import MyDocuments from "@/features/MyDocuments";

export const metadata: Metadata = { title: "나의 문서함" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="🗂 나의 문서함" desc="내가 저장한 문서와 등록한 양식입니다. 다른 사람(관리자 포함)은 내 문서를 볼 수 없습니다." />
      <MyDocuments />
    </div>
  );
}
