// 문서 일괄 생성: 한 번 입력한 업무 정보를 여러 문서 양식에 나눠 담는다 (규칙 기반, AI 없음)
import { josa, toNumber } from "@/lib/korean";
import type { Block } from "@/lib/doc/blocks";
import type { DocType } from "@/lib/types";
import { emptyDraft, generateDraft, type DraftInput } from "./draft";
import { emptyLetter, generateLetter, type LetterInput } from "./letter";
import { emptyMessage, generateMessage, type MessageInput } from "./message";
import { emptyPlan, generatePlan, planTitle, type PlanInput } from "./plan";
import { emptyPurchase, generatePurchase, type PurchaseInput } from "./purchase";
import { emptyReport, type ReportInput } from "./report";

export type BatchInput = {
  subject: string;
  purpose: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  place: string;
  target: string;
  manager: string;
  contact: string;
  budgetAmount: string;
  budgetItem: string;
  budgetBasis: string;
  schoolName: string;
  outputs: OutputKey[];
};

export const OUTPUTS = [
  { key: "draft", label: "내부결재문", docType: "draft" },
  { key: "plan", label: "운영계획서", docType: "plan" },
  { key: "purchase", label: "물품 품의문", docType: "purchase" },
  { key: "staff", label: "교직원 메시지", docType: "message" },
  { key: "student", label: "학생 안내문", docType: "message" },
  { key: "letter", label: "가정통신문", docType: "letter" },
] as const;
export type OutputKey = (typeof OUTPUTS)[number]["key"];

export const emptyBatch: BatchInput = {
  subject: "",
  purpose: "",
  date: "",
  endDate: "",
  startTime: "",
  endTime: "",
  place: "",
  target: "",
  manager: "",
  contact: "",
  budgetAmount: "",
  budgetItem: "",
  budgetBasis: "",
  schoolName: "",
  outputs: ["draft", "plan", "staff", "letter"],
};

export type BatchResult = {
  key: OutputKey;
  label: string;
  docType: DocType;
  input: object;
  title: string;
  text: string;
  blocks?: Block[];
  warnings: string[];
};

const when = (b: BatchInput) => ({ date: b.date, endDate: b.endDate, startTime: b.startTime, endTime: b.endTime });

export function toDraft(b: BatchInput, withPlan: boolean): DraftInput {
  return {
    ...emptyDraft,
    type: "실시",
    subject: b.subject,
    purpose: b.purpose,
    ...when(b),
    place: b.place,
    target: b.target,
    manager: b.manager,
    budgetAmount: b.budgetAmount,
    budgetItem: b.budgetItem,
    budgetBasis: b.budgetBasis,
    extras: [],
    attachments: withPlan && b.subject.trim() ? [{ name: planTitle(b.subject), copies: 1 }] : [],
  };
}

export function toPlan(b: BatchInput): PlanInput {
  return {
    ...emptyPlan,
    subject: b.subject,
    purpose: b.purpose,
    ...when(b),
    place: b.place,
    target: b.target,
    roles: b.manager.trim() ? [{ name: b.manager, role: "총괄 기획 및 운영" }] : emptyPlan.roles,
    budgetItem: b.budgetItem,
  };
}

export function toPurchase(b: BatchInput): PurchaseInput {
  return { ...emptyPurchase, category: "행사 물품", subject: b.subject, purpose: b.purpose, budgetItem: b.budgetItem, manager: b.manager };
}

function purposeSentence(b: BatchInput) {
  const p = b.purpose.trim();
  return p ? `${p.replace(/[.。]$/, "")}${/(위해|위하여)$/.test(p) ? "" : "을 위하여"} 운영합니다.` : "";
}

export function toStaffMessage(b: BatchInput): MessageInput {
  return {
    ...emptyMessage,
    target: "교직원",
    type: "안내",
    tone: "정중하게",
    subject: b.subject,
    content: purposeSentence(b),
    ...when(b),
    place: b.place,
    notes: b.target.trim() ? `대상: ${b.target.trim()}` : "",
    contact: b.contact || b.manager,
    sender: b.manager,
  };
}

export function toStudentMessage(b: BatchInput): MessageInput {
  return {
    ...emptyMessage,
    target: "학생",
    type: "안내",
    tone: "친근하게",
    subject: b.subject,
    content: b.subject.trim() ? `${josa(b.subject.trim(), "을/를")} 운영해요. 많이 참여해 주세요!` : "",
    ...when(b),
    place: b.place,
    contact: b.manager,
    withEmoji: true,
  };
}

export function toLetter(b: BatchInput): LetterInput {
  // 학교 예산(소요 예산)은 학부모 부담 비용이 아니므로 통신문에는 넣지 않는다
  return {
    ...emptyLetter,
    kind: "행사 안내",
    title: b.subject.trim() ? `${b.subject.trim()} 안내` : "",
    schoolName: b.schoolName,
    intro: b.purpose.trim()
      ? `${b.purpose.trim().replace(/[.。]$/, "")}${/(위해|위하여)$/.test(b.purpose.trim()) ? "" : "을 위하여"} 다음과 같이 ${josa(b.subject.trim() || "행사", "을/를")} 운영하고자 합니다.`
      : "",
    ...when(b),
    place: b.place,
    target: b.target,
    contact: b.contact,
  };
}

export function toReport(b: BatchInput): ReportInput {
  return { ...emptyReport, subject: b.subject, purpose: b.purpose, ...when(b), place: b.place, target: b.target };
}

export function generateBatch(b: BatchInput): BatchResult[] {
  const withPlan = b.outputs.includes("plan");
  return OUTPUTS.filter((o) => b.outputs.includes(o.key)).map((o) => {
    switch (o.key) {
      case "draft": {
        const input = toDraft(b, withPlan);
        const r = generateDraft(input);
        return { ...o, input, title: r.title, text: r.title ? `제목: ${r.title}\n\n${r.text}` : r.text, warnings: r.warnings };
      }
      case "plan": {
        const input = toPlan(b);
        const r = generatePlan(input);
        return { ...o, input, title: r.title, text: r.text, blocks: r.blocks, warnings: r.warnings.filter((w) => !w.startsWith("선택했지만")) };
      }
      case "purchase": {
        const input = toPurchase(b);
        const r = generatePurchase(input);
        return { ...o, input, title: r.title, text: r.title ? `제목: ${r.title}\n\n${r.text}` : r.text, warnings: ["물품 내역(단가·수량)은 편집 화면에서 입력하세요.", ...r.warnings.filter((w) => !w.includes("물품명"))] };
      }
      case "staff":
      case "student": {
        const input = o.key === "staff" ? toStaffMessage(b) : toStudentMessage(b);
        const r = generateMessage(input);
        return { ...o, input, title: `[안내] ${b.subject.trim()}`, text: r.text, warnings: r.warnings };
      }
      case "letter": {
        const input = toLetter(b);
        const r = generateLetter(input);
        return { ...o, input, title: r.title, text: r.text, blocks: r.blocks, warnings: r.warnings };
      }
    }
  });
}

export function batchWarnings(b: BatchInput): string[] {
  const w: string[] = [];
  if (!b.subject.trim()) w.push("업무명을 입력하세요.");
  if (!b.purpose.trim()) w.push("목적을 입력하세요.");
  if (!b.date) w.push("일시를 입력하세요.");
  if (toNumber(b.budgetAmount) > 0 && !b.budgetBasis.trim()) w.push("예산 산출 근거를 입력하세요.");
  if (b.outputs.length === 0) w.push("만들 문서를 1개 이상 고르세요.");
  return w;
}
