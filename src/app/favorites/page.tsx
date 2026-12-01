import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import Favorites from "@/features/Favorites";

export const metadata: Metadata = { title: "즐겨찾기" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="⭐ 즐겨찾기" desc="자주 쓰는 양식을 모아 두었습니다." />
      <Favorites />
    </div>
  );
}
