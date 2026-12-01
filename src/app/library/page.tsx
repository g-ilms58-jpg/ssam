import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import Library from "@/features/Library";

export const metadata: Metadata = { title: "공용 자료실" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="📚 공용 자료실" desc="선생님들이 함께 만들어 가는 문서 양식입니다. 관리자 승인을 거친 양식만 공개됩니다." />
        <Link href="/templates/new" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
          + 양식 등록
        </Link>
      </div>
      <Library />
    </div>
  );
}
