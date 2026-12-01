import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import TemplateEditor from "@/features/TemplateEditor";

export const metadata: Metadata = { title: "양식 수정" };

export default async function Page({ params }: PageProps<"/templates/[id]/edit">) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <PageHeader title="✏️ 양식 수정" desc="수정하면 이전 내용은 변경 이력으로 보관됩니다." />
      <TemplateEditor id={id} />
    </div>
  );
}
