"use client";

import { useMemo } from "react";
import DocActions, { LoadedNotice, useDocLoader } from "@/components/DocActions";
import ResultPanel, { useCopy } from "@/components/ResultPanel";
import { AttachmentsEditor, FormLayout, RelatedDocsEditor } from "@/components/DocFields";
import { Card, Chips, DateInput, Field, SmallButton, Text, inputCls } from "@/components/ui";
import {
  PURCHASE_CATEGORIES,
  emptyItem,
  emptyPurchase,
  generatePurchase,
  subtotal,
  total,
  type PurchaseInput,
  type PurchaseItem,
} from "@/lib/generators/purchase";
import { formatAmount, formatNumber, toNumber } from "@/lib/korean";
import { useLocalState } from "@/lib/useLocalState";

function NumberCell({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const n = toNumber(value);
  return (
    <input
      className={`${inputCls} text-right`}
      inputMode="numeric"
      placeholder={placeholder}
      value={value === "" ? "" : formatNumber(n)}
      onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
    />
  );
}

export default function PurchaseForm() {
  const [v, setV, resetState] = useLocalState<PurchaseInput>("ssam:purchase", emptyPurchase);
  const { docId, setDocId, source } = useDocLoader("purchase", setV, emptyPurchase);
  const reset = () => {
    resetState();
    setDocId(null);
  };
  const set = <K extends keyof PurchaseInput>(k: K) => (val: PurchaseInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const result = useMemo(() => generatePurchase(v), [v]);
  const sum = total(v.items);
  const { copied, copy } = useCopy();

  const updateItem = (i: number, patch: Partial<PurchaseItem>) =>
    set("items")(v.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  return (
    <FormLayout
      form={
        <>
          <LoadedNotice text={source} />
          <Card title="품의 종류" action={<SmallButton onClick={reset}>새로 작성</SmallButton>}>
            <Chips options={PURCHASE_CATEGORIES} value={v.category} onChange={set("category")} />
          </Card>

          <Card title="기본 정보">
            <Field label="사업(업무)명" required hint="예: '2학년 정보 수업' → 제목 '2학년 정보 수업 학습준비물 구입'">
              <Text value={v.subject} onChange={set("subject")} placeholder="예: 2학년 정보 수업" />
            </Field>
            <Field label="구입 목적">
              <Text value={v.purpose} onChange={set("purpose")} placeholder="예: 코딩 실습용 기자재 확보" />
            </Field>
          </Card>

          <Card
            title="물품 구입 내역"
            action={<SmallButton onClick={() => set("items")([...v.items, { ...emptyItem }])}>+ 물품 추가</SmallButton>}
          >
            <p className="-mt-2 text-xs text-gray-400">단가와 수량을 바꾸면 소계와 총 소요 예산이 자동 계산됩니다.</p>
            {v.items.map((it, i) => (
              <div key={i} className="rounded-lg bg-gray-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">물품 {i + 1}</span>
                  {v.items.length > 1 && (
                    <SmallButton variant="danger" onClick={() => set("items")(v.items.filter((_, idx) => idx !== i))}>
                      삭제
                    </SmallButton>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className={inputCls} placeholder="물품명 (예: 학생용 키보드)" value={it.name} onChange={(e) => updateItem(i, { name: e.target.value })} />
                  <input className={inputCls} placeholder="규격 (선택)" value={it.spec} onChange={(e) => updateItem(i, { spec: e.target.value })} />
                </div>
                <div className="mt-2 grid grid-cols-[1fr_1fr_4rem] gap-2 sm:grid-cols-[1fr_1fr_4rem_1fr] sm:items-center">
                  <NumberCell value={it.price} onChange={(val) => updateItem(i, { price: val })} placeholder="단가(원)" />
                  <NumberCell value={it.qty} onChange={(val) => updateItem(i, { qty: val })} placeholder="수량" />
                  <input className={inputCls} placeholder="단위" value={it.unit} onChange={(e) => updateItem(i, { unit: e.target.value })} />
                  <div className="col-span-3 text-right text-sm sm:col-span-1">
                    소계 <span className="font-semibold">{formatNumber(subtotal(it))}원</span>
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-lg bg-brand-50 px-4 py-3">
              <span className="font-medium text-brand-700">총 소요 예산</span>
              <div className="text-right">
                <div className="text-xl font-bold text-brand-700">{formatNumber(sum)}원</div>
                {sum > 0 && <div className="text-xs text-brand-600">{formatAmount(sum)}</div>}
              </div>
            </div>
          </Card>

          <Card title="예산·납품">
            <Field label="예산 과목">
              <Text value={v.budgetItem} onChange={set("budgetItem")} placeholder="예: 정보교육 운영 - 일반수용비" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="납품 장소">
                <Text value={v.deliveryPlace} onChange={set("deliveryPlace")} placeholder="예: 컴퓨터실" />
              </Field>
              <Field label="납품 희망일">
                <DateInput value={v.deliveryDate} onChange={set("deliveryDate")} />
              </Field>
            </div>
            <Field label="담당자">
              <Text value={v.manager} onChange={set("manager")} placeholder="예: 정보부 ○○○" />
            </Field>
          </Card>

          <RelatedDocsEditor value={v.related} onChange={set("related")} />
          <AttachmentsEditor value={v.attachments} onChange={set("attachments")} />
        </>
      }
      result={
        <ResultPanel
          title={result.title}
          text={result.text}
          warnings={result.warnings}
          filename={result.title || "물품 구입 품의"}
          actions={(shown) => (
            <DocActions
              docType="purchase"
              title={result.title || "물품 구입 품의"}
              body={result.title ? `제목: ${result.title}\n\n${shown}` : shown}
              content={v}
              docId={docId}
              setDocId={setDocId}
            />
          )}
          extra={
            result.basis && (
              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                  <span>산출 근거 (자동 생성)</span>
                  <button type="button" className="text-brand-600 hover:underline" onClick={() => copy("basis", result.basis)}>
                    {copied === "basis" ? "✓ 복사됨" : "산출 근거 복사"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 font-mono text-[13px] leading-6">{result.basis}</pre>
              </div>
            )
          }
        />
      }
    />
  );
}
