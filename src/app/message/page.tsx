import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import MessageForm from "@/features/MessageForm";

export const metadata: Metadata = { title: "메시지 작성" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader title="💬 메시지 작성" desc="대상·유형·문체를 고르고 내용을 입력하면 바로 보낼 수 있는 메시지가 만들어집니다." />
      <MessageForm />
    </div>
  );
}
