import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import PurchaseForm from "@/features/PurchaseForm";

export const metadata: Metadata = { title: "물품 구입 품의" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <PageHeader
        title="🧾 물품 구입 품의"
        desc="물품별 단가와 수량을 입력하면 소요 예산 · 산출 근거 · 금액 한글 표기가 자동으로 계산된 품의문이 만들어집니다."
      />
      <PurchaseForm />
    </div>
  );
}
