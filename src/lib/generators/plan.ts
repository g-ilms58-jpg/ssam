import { formatAmount, formatNumber, formatSchedule, toNumber } from "@/lib/korean";
import { blocksToText, labeledBlocks, listBlocks, numberedSections, type Block } from "@/lib/doc/blocks";
import { sensitiveWarnings } from "./common";
import { emptyItem, subtotal, validItems, type PurchaseItem } from "./purchase";

export const PLAN_SECTIONS = [
  "추진 목적",
  "추진 방침",
  "운영 개요",
  "세부 추진 계획",
  "프로그램 일정",
  "업무 분장",
  "소요 예산",
  "안전관리 계획",
  "기대 효과",
] as const;
export type PlanSection = (typeof PLAN_SECTIONS)[number];

export type ScheduleRow = { when: string; content: string; note: string };
export type RoleRow = { name: string; role: string };

export type PlanInput = {
  subject: string;
  sections: PlanSection[];
  purpose: string;
  policy: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  place: string;
  target: string;
  method: string;
  details: string;
  schedule: ScheduleRow[];
  roles: RoleRow[];
  budget: PurchaseItem[];
  budgetItem: string;
  safety: string;
  effects: string;
};

export const emptyPlan: PlanInput = {
  subject: "",
  sections: [...PLAN_SECTIONS],
  purpose: "",
  policy: "",
  date: "",
  endDate: "",
  startTime: "",
  endTime: "",
  place: "",
  target: "",
  method: "",
  details: "",
  schedule: [{ when: "", content: "", note: "" }],
  roles: [{ name: "", role: "" }],
  budget: [{ ...emptyItem }],
  budgetItem: "",
  safety: "",
  effects: "",
};

export function planTitle(subject: string) {
  const s = subject.trim();
  if (!s) return "";
  return /계획(서)?$/.test(s) ? s : `${s} 운영 계획`;
}

/** 예산 표 블록 (운영계획서·결과보고서에서 공용) */
export function budgetBlocks(items: PurchaseItem[], budgetItem: string): Block[] {
  const valid = validItems(items);
  if (!valid.length) return [];
  const sum = valid.reduce((s, it) => s + subtotal(it), 0);
  const blocks: Block[] = [{ t: "line", text: `가. 총 소요 예산: ${formatAmount(sum)}`, level: 1 }];
  if (budgetItem.trim()) blocks.push({ t: "line", text: `나. 예산 과목: ${budgetItem.trim()}`, level: 1 });
  blocks.push({ t: "line", text: `${budgetItem.trim() ? "다" : "나"}. 산출 내역`, level: 1 });
  blocks.push({
    t: "table",
    level: 2,
    head: ["품목", "규격", "단가(원)", "수량", "금액(원)"],
    rows: [
      ...valid.map((it) => [
        it.name.trim(),
        it.spec.trim(),
        formatNumber(toNumber(it.price)),
        `${formatNumber(toNumber(it.qty))}${it.unit.trim() || "개"}`,
        formatNumber(subtotal(it)),
      ]),
      ["합계", "", "", "", formatNumber(sum)],
    ],
  });
  return blocks;
}

export function generatePlan(i: PlanInput): { title: string; blocks: Block[]; text: string; warnings: string[] } {
  const on = (s: PlanSection) => i.sections.includes(s);
  const title = planTitle(i.subject);
  const schedule = i.schedule.filter((r) => r.when.trim() || r.content.trim());
  const roles = i.roles.filter((r) => r.name.trim() || r.role.trim());

  const body = numberedSections([
    { title: "추진 목적", body: on("추진 목적") ? listBlocks(i.purpose) : [] },
    { title: "추진 방침", body: on("추진 방침") ? listBlocks(i.policy) : [] },
    {
      title: "운영 개요",
      body: on("운영 개요")
        ? labeledBlocks([
            ["일시", formatSchedule(i.date, i.endDate, i.startTime, i.endTime)],
            ["장소", i.place],
            ["대상", i.target],
            ["운영 방법", i.method],
          ])
        : [],
    },
    { title: "세부 추진 계획", body: on("세부 추진 계획") ? listBlocks(i.details) : [] },
    {
      title: "프로그램 일정",
      body:
        on("프로그램 일정") && schedule.length
          ? [{ t: "table", level: 1, head: ["일시", "내용", "비고"], rows: schedule.map((r) => [r.when, r.content, r.note]) }]
          : [],
    },
    {
      title: "업무 분장",
      body:
        on("업무 분장") && roles.length
          ? [{ t: "table", level: 1, head: ["담당", "업무 내용"], rows: roles.map((r) => [r.name, r.role]) }]
          : [],
    },
    { title: "소요 예산", body: on("소요 예산") ? budgetBlocks(i.budget, i.budgetItem) : [] },
    { title: "안전관리 계획", body: on("안전관리 계획") ? listBlocks(i.safety) : [] },
    { title: "기대 효과", body: on("기대 효과") ? listBlocks(i.effects) : [] },
  ]);

  const blocks: Block[] = title ? [{ t: "title", text: title }, ...body] : body;

  const warnings: string[] = [];
  if (!i.subject.trim()) warnings.push("사업(행사)명을 입력하세요.");
  if (on("추진 목적") && !i.purpose.trim()) warnings.push("추진 목적을 입력하세요.");
  if (on("운영 개요") && !i.date) warnings.push("운영 일시를 입력하세요.");
  if (i.date && i.endDate && i.endDate < i.date) warnings.push("종료일이 시작일보다 빠릅니다.");
  const emptySections = i.sections.filter(
    (s) => !body.some((b) => b.t === "heading" && b.text.endsWith(s)),
  );
  if (emptySections.length) warnings.push(`선택했지만 내용이 없어 빠진 항목: ${emptySections.join(", ")}`);
  if (on("안전관리 계획") && /체험|캠프|현장|야외|수련/.test(i.subject) && !i.safety.trim())
    warnings.push("체험·야외 활동은 안전관리 계획을 꼭 넣어 주세요.");
  warnings.push(...sensitiveWarnings([i.purpose, i.details, i.target, ...roles.map((r) => r.name)].join("\n")));

  return { title, blocks, text: blocksToText(blocks), warnings };
}
