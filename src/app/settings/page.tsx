import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import MySettings from "@/features/MySettings";

export const metadata: Metadata = { title: "내 설정" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="🙋 내 설정" desc="이름, 소속 부서, 자주 쓰는 문체를 설정합니다." />
      <MySettings />
    </div>
  );
}
