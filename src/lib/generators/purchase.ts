import {
  appendEnd,
  formatAmount,
  formatNumber,
  josa,
  renderAttachments,
  renderItems,
  toNumber,
  formatDate,
  type Attachment,
  type Item,
} from "@/lib/korean";
import { relatedLines, sensitiveWarnings, validRelated, type RelatedDoc } from "./common";

export const PURCHASE_CATEGORIES = ["학습준비물", "소모품", "기자재", "행사 물품", "협의회비", "간식 구입"] as const;
export type PurchaseCategory = (typeof PURCHASE_CATEGORIES)[number];

export type PurchaseItem = { name: string; spec: string; price: string; qty: string; unit: string };

export type PurchaseInput = {
  category: PurchaseCategory;
  subject: string;
  purpose: string;
  items: PurchaseItem[];
  budgetItem: string;
  deliveryDate: string;
  deliveryPlace: string;
  manager: string;
  related: RelatedDoc[];
  attachments: Attachment[];
};

export const emptyItem: PurchaseItem = { name: "", spec: "", price: "", qty: "", unit: "개" };

export const emptyPurchase: PurchaseInput = {
  category: "학습준비물",
  subject: "",
  purpose: "",
  items: [{ ...emptyItem }],
  budgetItem: "",
  deliveryDate: "",
  deliveryPlace: "",
  manager: "",
  related: [],
  attachments: [],
};

const CATEGORY_WORD: Record<PurchaseCategory, string> = {
  학습준비물: "학습준비물",
  소모품: "소모품",
  기자재: "기자재",
  "행사 물품": "행사 물품",
  협의회비: "협의회 물품",
  "간식 구입": "간식",
};

export function subtotal(it: PurchaseItem) {
  return toNumber(it.price) * toNumber(it.qty);
}

export function validItems(items: PurchaseItem[]) {
  return items.filter((it) => it.name.trim() && subtotal(it) > 0);
}

export function total(items: PurchaseItem[]) {
  return validItems(items).reduce((sum, it) => sum + subtotal(it), 0);
}

function itemName(it: PurchaseItem) {
  return it.spec.trim() ? `${it.name.trim()}(${it.spec.trim()})` : it.name.trim();
}

/** "학생용 키보드: 15,000원 × 30개 = 450,000원" */
export function basisLine(it: PurchaseItem) {
  const unit = it.unit.trim() || "개";
  return `${itemName(it)}: ${formatNumber(toNumber(it.price))}원 × ${formatNumber(toNumber(it.qty))}${unit} = ${formatNumber(subtotal(it))}원`;
}

/** 산출 근거 (따로 복사해서 쓰는 용도) */
export function basisText(items: PurchaseItem[]): string {
  const valid = validItems(items);
  if (!valid.length) return "";
  return [...valid.map(basisLine), `합계: 금${formatNumber(total(items))}원`].join("\n");
}

export function purchaseTitle(i: PurchaseInput) {
  const s = i.subject.trim();
  if (!s) return "";
  return i.category === "협의회비" ? `${s} 협의회비 집행` : `${s} ${CATEGORY_WORD[i.category]} 구입`;
}

export function generatePurchase(i: PurchaseInput): { title: string; text: string; basis: string; warnings: string[] } {
  const valid = validItems(i.items);
  const sum = total(i.items);
  const related = validRelated(i.related);
  const head = relatedLines(i.related);
  const no = head.length ? 2 : 1;
  const s = i.subject.trim() || "○○";
  const word = CATEGORY_WORD[i.category];
  const lead = related.length ? "위 호와 관련하여 " : "";
  const sentence =
    i.category === "협의회비"
      ? `${lead}${s} 협의회비를 다음과 같이 집행하고자 합니다.`
      : `${lead}${s}에 필요한 ${josa(word, "을/를")} 다음과 같이 구입하고자 합니다.`;

  const items: Item[] = [];
  if (i.purpose.trim()) items.push({ text: `구입 목적: ${i.purpose.trim()}` });
  if (valid.length) {
    items.push({ text: `구입 품목: ${valid[0].name.trim()}${valid.length > 1 ? ` 외 ${valid.length - 1}종` : ""}` });
    items.push({ text: `소요 예산: ${formatAmount(sum)}` });
  }
  if (i.budgetItem.trim()) items.push({ text: `예산 과목: ${i.budgetItem.trim()}` });
  if (valid.length) items.push({ text: "산출 근거", children: valid.map((it) => ({ text: basisLine(it) })) });
  if (i.deliveryPlace.trim()) items.push({ text: `납품 장소: ${i.deliveryPlace.trim()}` });
  if (i.deliveryDate) items.push({ text: `납품 희망일: ${formatDate(i.deliveryDate)}` });
  if (i.manager.trim()) items.push({ text: `담당자: ${i.manager.trim()}` });

  const body = [...head, `${no}. ${sentence}`, ...renderItems(items, 1)].join("\n");
  const att = renderAttachments(i.attachments);
  const text = att ? `${body}\n\n${att}` : appendEnd(body);

  const warnings: string[] = [];
  if (!i.subject.trim()) warnings.push("사업(업무)명을 입력하세요.");
  if (!valid.length) warnings.push("물품명·단가·수량을 1개 이상 입력하세요.");
  const incomplete = i.items.filter((it) => (it.name.trim() || it.price || it.qty) && subtotal(it) === 0);
  if (incomplete.length) warnings.push("단가나 수량이 비어 있는 물품은 합계에서 제외됩니다.");
  if (valid.length && !i.budgetItem.trim()) warnings.push("예산 과목을 입력하세요.");
  if (related.some((d) => !d.number.trim() || !d.date)) warnings.push("관련 근거의 문서번호·시행일자를 실제 문서와 대조해 입력하세요.");
  warnings.push(...sensitiveWarnings(i.purpose));

  return { title: purchaseTitle(i), text, basis: basisText(i.items), warnings };
}
