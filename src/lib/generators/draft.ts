import {
  formatAmount,
  formatSchedule,
  josa,
  renderAttachments,
  renderItems,
  appendEnd,
  toNumber,
  type Attachment,
  type Item,
} from "@/lib/korean";
import { relatedLines, sensitiveWarnings, validAttachments, validRelated, type RelatedDoc } from "./common";

export const DRAFT_TYPES = ["실시", "운영", "구입", "지급", "위촉", "변경", "결과 보고"] as const;
export type DraftType = (typeof DRAFT_TYPES)[number];

export type ExtraItem = { label: string; value: string };

export type DraftInput = {
  type: DraftType;
  subject: string;
  purpose: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  place: string;
  target: string;
  manager: string;
  related: RelatedDoc[];
  budgetItem: string;
  budgetAmount: string;
  budgetBasis: string;
  extras: ExtraItem[];
  attachments: Attachment[];
};

export const emptyDraft: DraftInput = {
  type: "실시",
  subject: "",
  purpose: "",
  date: "",
  endDate: "",
  startTime: "",
  endTime: "",
  place: "",
  target: "",
  manager: "",
  related: [],
  budgetItem: "",
  budgetAmount: "",
  budgetBasis: "",
  extras: [{ label: "주요 내용", value: "" }],
  attachments: [],
};

/** 기안 유형별로 자주 쓰는 세부 항목 */
export const EXTRA_PRESETS: Record<DraftType, string[]> = {
  실시: ["주요 내용"],
  운영: ["운영 내용"],
  구입: ["구입 품목"],
  지급: ["지급 대상", "지급 내역"],
  위촉: ["위촉 대상", "위촉 기간"],
  변경: ["변경 사유", "변경 전", "변경 후"],
  "결과 보고": ["운영 결과", "참여 인원"],
};

const TITLE_SUFFIX: Record<DraftType, string> = {
  실시: "실시",
  운영: "운영",
  구입: "구입",
  지급: "지급",
  위촉: "위촉",
  변경: "계획 변경",
  "결과 보고": "결과 보고",
};

export function draftTitle(i: DraftInput): string {
  const s = i.subject.trim();
  if (!s) return "";
  const suffix = TITLE_SUFFIX[i.type];
  return s.endsWith(suffix) ? s : `${s} ${suffix}`;
}

function mainSentence(i: DraftInput, hasRelated: boolean): string {
  const s = i.subject.trim() || "○○";
  const lead = hasRelated ? "위 호와 관련하여 " : "";
  switch (i.type) {
    case "실시": return `${lead}${josa(s, "을/를")} 다음과 같이 실시하고자 합니다.`;
    case "운영": return `${lead}${josa(s, "을/를")} 다음과 같이 운영하고자 합니다.`;
    case "구입": return `${lead}${josa(s, "을/를")} 위한 물품을 다음과 같이 구입하고자 합니다.`;
    case "지급": return `${lead}${josa(s, "을/를")} 다음과 같이 지급하고자 합니다.`;
    case "위촉": return `${lead}${josa(s, "을/를")} 다음과 같이 위촉하고자 합니다.`;
    case "변경": return `${lead}${s} 계획을 다음과 같이 변경하고자 합니다.`;
    case "결과 보고": return `${lead}${s} 결과를 다음과 같이 보고합니다.`;
  }
}

export function generateDraft(i: DraftInput): { title: string; text: string; warnings: string[] } {
  const related = validRelated(i.related);
  const head = relatedLines(i.related);
  const sectionNo = head.length ? 2 : 1;

  const items: Item[] = [];
  const add = (label: string, value: string) => value.trim() && items.push({ text: `${label}: ${value.trim()}` });
  add("목적", i.purpose);
  add("일시", formatSchedule(i.date, i.endDate, i.startTime, i.endTime));
  add("장소", i.place);
  add("대상", i.target);
  for (const x of i.extras) {
    if (!x.label.trim() || !x.value.trim()) continue;
    const valueLines = x.value.split(/\n+/).map((v) => v.trim()).filter(Boolean);
    if (valueLines.length > 1) items.push({ text: x.label.trim(), children: valueLines.map((v) => ({ text: v })) });
    else items.push({ text: `${x.label.trim()}: ${valueLines[0]}` });
  }

  const amount = toNumber(i.budgetAmount);
  if (amount > 0) {
    const children: Item[] = [];
    if (i.budgetItem.trim()) children.push({ text: `예산 과목: ${i.budgetItem.trim()}` });
    const basis = i.budgetBasis.split(/\n+/).map((v) => v.trim()).filter(Boolean);
    if (basis.length === 1) children.push({ text: `산출 근거: ${basis[0]}` });
    else if (basis.length > 1) children.push({ text: "산출 근거", children: basis.map((b) => ({ text: b })) });
    items.push({ text: `소요 예산: ${formatAmount(amount)}`, children });
  }
  add("담당자", i.manager);

  const body = [
    ...head,
    `${sectionNo}. ${mainSentence(i, related.length > 0)}`,
    ...renderItems(items, 1).map((l) => l),
  ];

  const attachments = renderAttachments(i.attachments);
  let text = body.join("\n");
  text = attachments ? `${text}\n\n${attachments}` : appendEnd(text);

  const warnings: string[] = [];
  if (!i.subject.trim()) warnings.push("업무명을 입력하세요.");
  if (["실시", "운영"].includes(i.type) && !i.date) warnings.push("일시를 입력하세요.");
  if (["실시", "운영", "구입"].includes(i.type) && !i.purpose.trim()) warnings.push("목적을 입력하세요.");
  if (i.date && i.endDate && i.endDate < i.date) warnings.push("종료일이 시작일보다 빠릅니다.");
  if (amount > 0 && !i.budgetBasis.trim()) warnings.push("소요 예산의 산출 근거를 입력하세요.");
  if (amount > 0 && !i.budgetItem.trim()) warnings.push("예산 과목을 입력하세요.");
  if (related.some((d) => !d.number.trim() || !d.date)) warnings.push("관련 근거의 문서번호·시행일자를 실제 문서와 대조해 입력하세요.");
  if (validAttachments(i.attachments).length === 0 && i.type === "결과 보고") warnings.push("결과 보고에는 보통 결과보고서를 붙임으로 첨부합니다.");
  warnings.push(...sensitiveWarnings([i.purpose, i.target, ...i.extras.map((x) => x.value)].join("\n")));

  return { title: draftTitle(i), text, warnings };
}
