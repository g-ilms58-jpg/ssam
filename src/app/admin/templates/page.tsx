import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import AdminOnly from "@/features/admin/AdminOnly";
import AdminTemplates from "@/features/admin/AdminTemplates";

export const metadata: Metadata = { title: "양식 승인·관리" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="✅ 양식 승인·관리" desc="공유 신청된 양식을 검토해 공용 자료실에 공개하거나 반려합니다." />
      <AdminOnly>
        <AdminTemplates />
      </AdminOnly>
    </div>
  );
}
