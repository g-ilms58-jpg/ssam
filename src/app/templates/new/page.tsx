import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import TemplateEditor from "@/features/TemplateEditor";

export const metadata: Metadata = { title: "양식 등록" };

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <PageHeader
        title="➕ 양식 등록"
        desc="잘 만든 기안문·메시지를 개인정보 없는 양식으로 등록해 두고, 필요하면 공용 자료실에 공유하세요."
      />
      <TemplateEditor />
    </div>
  );
}
