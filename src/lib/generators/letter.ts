import { formatAmount, formatDate, formatSchedule, itemMark, toNumber } from "@/lib/korean";
import { blocksToText, type Block } from "@/lib/doc/blocks";
import { sensitiveWarnings } from "./common";

export const LETTER_KINDS = ["행사 안내", "참가자 모집", "신청서", "설문조사", "교육활동 안내"] as const;
export type LetterKind = (typeof LETTER_KINDS)[number];

export type LetterInput = {
  kind: LetterKind;
  title: string;
  schoolName: string;
  intro: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  place: string;
  target: string;
  supplies: string;
  cost: string;
  howTo: string;
  deadline: string;
  contact: string;
  extra: string;
  questions: string;
  replySlip: boolean;
  issueDate: string;
};

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const emptyLetter: LetterInput = {
  kind: "행사 안내",
  title: "",
  schoolName: "",
  intro: "",
  date: "",
  endDate: "",
  startTime: "",
  endTime: "",
  place: "",
  target: "",
  supplies: "",
  cost: "",
  howTo: "",
  deadline: "",
  contact: "",
  extra: "",
  questions: "",
  replySlip: false,
  issueDate: "",
};

/** 회신서가 기본으로 필요한 유형 */
export const NEEDS_REPLY: LetterKind[] = ["참가자 모집", "신청서", "설문조사"];

const SLIP_TITLE: Record<LetterKind, string> = {
  "행사 안내": "회신서",
  "참가자 모집": "참가 신청서",
  신청서: "신청서",
  설문조사: "설문지",
  "교육활동 안내": "회신서",
};

export function generateLetter(i: LetterInput): { title: string; blocks: Block[]; text: string; warnings: string[] } {
  const school = i.schoolName.trim() || "○○학교";
  const title = i.title.trim();
  const blocks: Block[] = [{ t: "center", text: "가 정 통 신 문", bold: true }];
  if (title) blocks.push({ t: "title", text: title });

  blocks.push({ t: "line", text: "학부모님, 안녕하십니까? 가정에 늘 건강과 행복이 가득하시기를 기원합니다." });
  i.intro
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((l) => blocks.push({ t: "line", text: l }));

  // 본문 항목
  const cost = toNumber(i.cost);
  const costText = i.cost.trim() ? (cost > 0 && /^[\d,\s원]+$/.test(i.cost.trim()) ? `${formatAmount(cost)}` : i.cost.trim()) : "";
  const pairs: [string, string][] = [
    ["일시", formatSchedule(i.date, i.endDate, i.startTime, i.endTime)],
    ["장소", i.place],
    ["대상", i.target],
    ["준비물", i.supplies],
    ["비용", costText],
    [i.kind === "설문조사" ? "응답 방법" : "신청 방법", i.howTo],
    [i.kind === "설문조사" ? "회신 기한" : "신청 기한", i.deadline ? `${formatDate(i.deadline)}까지` : ""],
    ["기타 사항", i.extra],
    ["문의", i.contact],
  ];
  const items = pairs.filter(([, v]) => v.trim());
  if (items.length) {
    blocks.push({ t: "blank" }, { t: "center", text: "- 다     음 -" }, { t: "blank" });
    items.forEach(([k, v], n) => {
      const lines = v.split("\n").map((x) => x.trim()).filter(Boolean);
      if (lines.length > 1) {
        blocks.push({ t: "line", text: `${itemMark(0, n)} ${k}` });
        lines.forEach((l, m) => blocks.push({ t: "line", text: `${itemMark(1, m)} ${l}`, level: 1 }));
      } else blocks.push({ t: "line", text: `${itemMark(0, n)} ${k}: ${lines[0]}` });
    });
  }

  blocks.push({ t: "blank" }, { t: "line", text: "가정에서도 많은 관심과 협조를 부탁드립니다." }, { t: "blank" });
  blocks.push({ t: "center", text: formatDate(i.issueDate || todayIso(), false) });
  blocks.push({ t: "blank" }, { t: "center", text: `${school}장`, bold: true });

  // 회신서 (절취선 아래)
  const reply = i.replySlip;
  if (reply) {
    const slip = SLIP_TITLE[i.kind];
    blocks.push({ t: "cut" });
    blocks.push({ t: "center", text: `${title ? `${title} ` : ""}${slip}`, bold: true }, { t: "blank" });
    blocks.push({ t: "table", head: ["학년", "반", "번호", "학생 이름"], rows: [["", "", "", ""]] });

    if (i.kind === "설문조사") {
      const qs = i.questions.split("\n").map((q) => q.trim()).filter(Boolean);
      qs.forEach((q, n) => {
        const [question, ...options] = q.split("/").map((s) => s.trim()).filter(Boolean);
        blocks.push({ t: "line", text: `${n + 1}. ${question}` });
        blocks.push({
          t: "line",
          level: 1,
          text: options.length ? options.map((o) => `□ ${o}`).join("   ") : "(                                                        )",
        });
      });
      if (!qs.length) blocks.push({ t: "line", text: "1. (설문 문항을 입력하세요)" });
    } else if (i.kind === "행사 안내" || i.kind === "교육활동 안내") {
      blocks.push({ t: "line", text: "위 내용을 확인하였습니다." });
    } else {
      blocks.push({ t: "line", text: `위 ${title || "행사"}에 다음과 같이 ${i.kind === "참가자 모집" ? "참가를" : ""} 신청합니다.`.replace(/\s+/g, " ") });
      blocks.push({ t: "line", level: 1, text: "□ 참가(신청)     □ 불참(미신청)" });
    }
    blocks.push({ t: "blank" });
    blocks.push({ t: "right", text: `${new Date().getFullYear()}.     .     .` });
    blocks.push({ t: "right", text: "보호자:                  (서명)" });
    blocks.push({ t: "blank" }, { t: "center", text: `${school}장 귀하`, bold: true });
  }

  const warnings: string[] = [];
  if (!title) warnings.push("가정통신문 제목을 입력하세요.");
  if (!i.schoolName.trim()) warnings.push("학교 이름을 입력하세요. (관리자가 학교 설정에 넣으면 자동으로 채워집니다)");
  if (NEEDS_REPLY.includes(i.kind) && !i.deadline) warnings.push("신청·회신 기한을 입력하세요.");
  if (i.kind === "설문조사" && !i.questions.trim()) warnings.push("설문 문항을 입력하세요.");
  if (i.deadline && i.date && i.deadline > i.date) warnings.push("신청 기한이 행사 일시보다 늦습니다.");
  warnings.push(...sensitiveWarnings([i.intro, i.extra, i.contact].join("\n")));

  return { title, blocks, text: blocksToText(blocks), warnings };
}
