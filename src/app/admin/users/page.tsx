import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import AdminOnly from "@/features/admin/AdminOnly";
import AdminUsers from "@/features/admin/AdminUsers";

export const metadata: Metadata = { title: "사용자 관리" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="👥 사용자 관리" desc="가입한 교직원의 접근 권한을 관리합니다. 학생·외부인 계정은 승인하지 마세요." />
      <AdminOnly>
        <AdminUsers />
      </AdminOnly>
    </div>
  );
}
