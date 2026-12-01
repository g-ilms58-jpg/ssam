import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import AdminOnly from "@/features/admin/AdminOnly";
import AdminSettings from "@/features/admin/AdminSettings";

export const metadata: Metadata = { title: "학교·부서 설정" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="⚙️ 학교·부서 설정" desc="학교 이름, 자동 승인 도메인, 부서 목록을 관리합니다." />
      <AdminOnly>
        <AdminSettings />
      </AdminOnly>
    </div>
  );
}
