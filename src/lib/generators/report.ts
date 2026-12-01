import { formatAmount, formatNumber, formatSchedule, toNumber } from "@/lib/korean";
import { blocksToText, labeledBlocks, listBlocks, numberedSections, type Block } from "@/lib/doc/blocks";
import { sensitiveWarnings } from "./common";

export const REPORT_SECTIONS = [
  "운영 목적",
  "운영 개요",
  "세부 운영 내용",
  "참여 인원 및 실적",
  "예산 집행 내역",
  "운영 성과",
  "문제점 및 개선 사항",
  "활동 사진",
  "향후 추진 방향",
] as const;
export type ReportSection = (typeof REPORT_SECTIONS)[number];

export type ParticipantRow = { group: string; planned: string; actual: string };
export type SpendRow = { item: string; budget: string; spent: string; note: string };

export type ReportInput = {
  subject: string;
  sections: ReportSection[];
  purpose: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  place: string;
  target: string;
  method: string;
  details: string;
  participants: ParticipantRow[];
  achievements: string;
  spending: SpendRow[];
  outcomes: string;
  issues: string;
  photoCount: number;
  photoCaptions: string[];
  next: string;
};

export const emptyReport: ReportInput = {
  subject: "",
  sections: [...REPORT_SECTIONS],
  purpose: "",
  date: "",
  endDate: "",
  startTime: "",
  endTime: "",
  place: "",
  target: "",
  method: "",
  details: "",
  participants: [{ group: "", planned: "", actual: "" }],
  achievements: "",
  spending: [{ item: "", budget: "", spent: "", note: "" }],
  outcomes: "",
  issues: "",
  photoCount: 4,
  photoCaptions: [],
  next: "",
};

export function reportTitle(subject: string) {
  const s = subject.trim().replace(/\s*(운영\s*)?계획(서)?$/, "");
  if (!s) return "";
  return /결과\s*보고(서)?$/.test(s) ? s : `${s} 운영 결과 보고`;
}

export function generateReport(i: ReportInput): { title: string; blocks: Block[]; text: string; warnings: string[] } {
  const on = (s: ReportSection) => i.sections.includes(s);
  const title = reportTitle(i.subject);
  const people = i.participants.filter((r) => r.group.trim() || r.planned.trim() || r.actual.trim());
  const spends = i.spending.filter((r) => r.item.trim() || toNumber(r.budget) || toNumber(r.spent));

  const peopleBlocks: Block[] = [];
  if (people.length) {
    const p = people.reduce((s, r) => s + toNumber(r.planned), 0);
    const a = people.reduce((s, r) => s + toNumber(r.actual), 0);
    const rows = people.map((r) => [r.group, r.planned ? `${formatNumber(toNumber(r.planned))}명` : "", r.actual ? `${formatNumber(toNumber(r.actual))}명` : ""]);
    if (people.length > 1) rows.push(["계", p ? `${formatNumber(p)}명` : "", a ? `${formatNumber(a)}명` : ""]);
    peopleBlocks.push({ t: "line", text: "가. 참여 인원", level: 1 });
    peopleBlocks.push({ t: "table", level: 2, head: ["구분", "계획", "실적"], rows });
    if (p > 0 && a > 0) peopleBlocks.push({ t: "line", text: `※ 참여율: ${Math.round((a / p) * 1000) / 10}%`, level: 2 });
  }
  if (i.achievements.trim()) {
    peopleBlocks.push({ t: "line", text: `${people.length ? "나" : "가"}. 주요 실적`, level: 1 });
    peopleBlocks.push(...listBlocks(i.achievements, 2));
  }

  const spendBlocks: Block[] = [];
  if (spends.length) {
    const b = spends.reduce((s, r) => s + toNumber(r.budget), 0);
    const x = spends.reduce((s, r) => s + toNumber(r.spent), 0);
    spendBlocks.push({
      t: "table",
      level: 1,
      head: ["항목", "예산액(원)", "집행액(원)", "비고"],
      rows: [
        ...spends.map((r) => [r.item, formatNumber(toNumber(r.budget)), formatNumber(toNumber(r.spent)), r.note]),
        ["합계", formatNumber(b), formatNumber(x), b > 0 ? `집행률 ${Math.round((x / b) * 1000) / 10}%` : ""],
      ],
    });
    if (x > 0) spendBlocks.push({ t: "line", text: `※ 총 집행액: ${formatAmount(x)}`, level: 1 });
  }

  const body = numberedSections([
    { title: "운영 목적", body: on("운영 목적") ? listBlocks(i.purpose) : [] },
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
    { title: "세부 운영 내용", body: on("세부 운영 내용") ? listBlocks(i.details) : [] },
    { title: "참여 인원 및 실적", body: on("참여 인원 및 실적") ? peopleBlocks : [] },
    { title: "예산 집행 내역", body: on("예산 집행 내역") ? spendBlocks : [] },
    { title: "운영 성과", body: on("운영 성과") ? listBlocks(i.outcomes) : [] },
    { title: "문제점 및 개선 사항", body: on("문제점 및 개선 사항") ? listBlocks(i.issues) : [] },
    {
      title: "활동 사진",
      body: on("활동 사진") && i.photoCount > 0 ? [{ t: "photos", count: i.photoCount, captions: i.photoCaptions }] : [],
    },
    { title: "향후 추진 방향", body: on("향후 추진 방향") ? listBlocks(i.next) : [] },
  ]);

  const blocks: Block[] = title ? [{ t: "title", text: title }, ...body] : body;

  const warnings: string[] = [];
  if (!i.subject.trim()) warnings.push("사업(행사)명을 입력하세요.");
  if (on("운영 성과") && !i.outcomes.trim()) warnings.push("운영 성과는 실제 운영 결과를 직접 입력하세요. (자동으로 만들지 않습니다)");
  if (on("참여 인원 및 실적") && !people.length && !i.achievements.trim()) warnings.push("참여 인원이나 실적을 실제 값으로 입력하세요.");
  if (spends.some((r) => toNumber(r.spent) > toNumber(r.budget) && toNumber(r.budget) > 0)) warnings.push("예산액보다 집행액이 큰 항목이 있습니다. 확인하세요.");
  if (i.date && i.endDate && i.endDate < i.date) warnings.push("종료일이 시작일보다 빠릅니다.");
  warnings.push(...sensitiveWarnings([i.details, i.achievements, i.outcomes, i.issues].join("\n")));

  return { title, blocks, text: blocksToText(blocks), warnings };
}
