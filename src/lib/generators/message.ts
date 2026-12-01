import { formatSchedule, josa } from "@/lib/korean";
import { sensitiveWarnings } from "./common";

export const TARGETS = ["교직원", "학생", "학부모", "외부 관계자"] as const;
export const MESSAGE_TYPES = ["안내", "협조", "요청", "독려", "감사", "사과", "변경", "긴급 공지"] as const;
export const TONES = ["정중하게", "간결하게", "친근하게", "공식적으로"] as const;
export const LENGTHS = ["짧게", "보통", "자세하게"] as const;

export type MessageInput = {
  target: (typeof TARGETS)[number];
  type: (typeof MESSAGE_TYPES)[number];
  tone: (typeof TONES)[number];
  length: (typeof LENGTHS)[number];
  subject: string;
  content: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  place: string;
  notes: string;
  cooperation: string;
  contact: string;
  sender: string;
  withTitle: boolean;
  withEmoji: boolean;
};

export const emptyMessage: MessageInput = {
  target: "교직원",
  type: "안내",
  tone: "정중하게",
  length: "보통",
  subject: "",
  content: "",
  date: "",
  endDate: "",
  startTime: "",
  endTime: "",
  place: "",
  notes: "",
  cooperation: "",
  contact: "",
  sender: "",
  withTitle: true,
  withEmoji: false,
};

const TYPE_EMOJI: Record<MessageInput["type"], string> = {
  안내: "📢", 협조: "🤝", 요청: "🙏", 독려: "⏰", 감사: "💐", 사과: "🙇", 변경: "🔄", "긴급 공지": "🚨",
};

const GREETING: Record<MessageInput["target"], Record<MessageInput["tone"], string>> = {
  교직원: {
    정중하게: "선생님들 안녕하십니까.",
    간결하게: "",
    친근하게: "선생님들, 안녕하세요!",
    공식적으로: "교직원 여러분께 알려드립니다.",
  },
  학생: {
    정중하게: "학생 여러분, 안녕하세요.",
    간결하게: "",
    친근하게: "여러분, 안녕하세요!",
    공식적으로: "학생 여러분께 안내합니다.",
  },
  학부모: {
    정중하게: "학부모님, 안녕하십니까. 가정에 늘 건강과 행복이 함께하시기를 바랍니다.",
    간결하게: "",
    친근하게: "학부모님, 안녕하세요.",
    공식적으로: "학부모님께 안내드립니다.",
  },
  "외부 관계자": {
    정중하게: "안녕하십니까.",
    간결하게: "",
    친근하게: "안녕하세요.",
    공식적으로: "안녕하십니까.",
  },
};

function opening(type: MessageInput["type"], subject: string): string {
  const s = subject.trim() || "업무";
  switch (type) {
    case "안내": return `${s}에 대해 안내드립니다.`;
    case "협조": return `${josa(s, "과/와")} 관련하여 협조를 부탁드립니다.`;
    case "요청": return `${josa(s, "과/와")} 관련하여 다음과 같이 요청드립니다.`;
    case "독려": return `${s} 기한이 다가와 다시 한번 안내드립니다.`;
    case "감사": return `${s}에 함께해 주셔서 진심으로 감사드립니다.`;
    case "사과": return `${josa(s, "과/와")} 관련하여 불편을 드려 진심으로 죄송합니다.`;
    case "변경": return `${s} 내용이 다음과 같이 변경되어 안내드립니다.`;
    case "긴급 공지": return `${josa(s, "과/와")} 관련하여 긴급히 알려드립니다.`;
  }
}

function closing(type: MessageInput["type"]): string {
  switch (type) {
    case "안내": return "많은 관심 부탁드립니다.";
    case "협조": return "바쁘시더라도 협조 부탁드립니다.";
    case "요청": return "기한 내 회신 부탁드립니다.";
    case "독려": return "아직 제출하지 않으신 분은 기한 내 제출 부탁드립니다.";
    case "감사": return "다시 한번 깊이 감사드립니다.";
    case "사과": return "앞으로 더 세심하게 준비하겠습니다. 너그러운 양해 부탁드립니다.";
    case "변경": return "혼선을 드려 죄송하며, 변경된 내용을 꼭 확인해 주시기 바랍니다.";
    case "긴급 공지": return "신속한 확인 부탁드립니다.";
  }
}

/** 문체에 맞게 문장 끝 다듬기 */
function applyTone(text: string, tone: MessageInput["tone"], target: MessageInput["target"]): string {
  if (target === "학생") text = text.replace(/않으신 분은/g, "않은 사람은");
  if (tone !== "친근하게") return text;
  let t = text
    .replace(/안내드립니다\./g, "안내드려요.")
    .replace(/알려드립니다\./g, "알려드려요.")
    .replace(/요청드립니다\./g, "요청드려요.")
    .replace(/감사드립니다\./g, "감사드려요.")
    .replace(/부탁드립니다\./g, "부탁드려요.")
    .replace(/죄송합니다\./g, "죄송해요.")
    .replace(/바랍니다\./g, "주세요.")
    .replace(/준비하겠습니다\./g, "준비할게요.");
  if (target === "학생") t = t.replace(/부탁드려요\./g, "부탁해요.").replace(/안내드려요\./g, "알려 줄게요.");
  return t;
}

function lines(text: string) {
  return text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
}

export function generateMessage(i: MessageInput): { text: string; warnings: string[] } {
  const e = i.withEmoji;
  const short = i.length === "짧게";
  const detailed = i.length === "자세하게";
  const out: string[] = [];

  if (i.withTitle && i.subject.trim()) {
    out.push(`${e ? TYPE_EMOJI[i.type] + " " : ""}[${i.type}] ${i.subject.trim()}`, "");
  }

  const greeting = short ? "" : GREETING[i.target][i.tone];
  if (greeting) out.push(greeting);
  out.push(opening(i.type, i.subject));
  if (i.content.trim()) out.push(...lines(i.content));
  out.push("");

  const bullet = (emoji: string) => (e ? `${emoji} ` : "○ ");
  const schedule = formatSchedule(i.date, i.endDate, i.startTime, i.endTime);
  if (schedule) out.push(`${bullet("📅")}일시: ${schedule}`);
  if (i.place.trim()) out.push(`${bullet("📍")}장소: ${i.place.trim()}`);

  const notes = lines(i.notes);
  if (notes.length) {
    if (short) out.push(...notes.map((n) => `${bullet("📌")}${n}`));
    else out.push(`${bullet("📌")}전달 사항`, ...notes.map((n) => `  - ${n}`));
  }
  const coop = lines(i.cooperation);
  if (coop.length) {
    if (short) out.push(...coop.map((n) => `${bullet("🙏")}${n}`));
    else out.push(`${bullet("🙏")}협조 사항`, ...coop.map((n) => `  - ${n}`));
  }
  if (i.contact.trim()) out.push(`${bullet("☎️")}문의: ${i.contact.trim()}`);
  if (out[out.length - 1] !== "") out.push("");

  if (!short || i.tone !== "간결하게") out.push(closing(i.type));
  if (detailed) out.push("궁금하신 점은 언제든지 문의해 주시기 바랍니다.");
  if (detailed || i.tone === "정중하게" || i.tone === "공식적으로") out.push("감사합니다.");
  if (i.sender.trim()) out.push("", `${i.sender.trim()} 드림`);

  const text = applyTone(out.join("\n").replace(/\n{3,}/g, "\n\n").trim(), i.tone, i.target);

  const warnings: string[] = [];
  if (!i.subject.trim()) warnings.push("제목(주제)을 입력하세요.");
  if (!i.content.trim() && !schedule && !notes.length) warnings.push("핵심 내용이나 일정, 전달 사항 중 하나 이상을 입력하세요.");
  if (i.date && i.endDate && i.endDate < i.date) warnings.push("종료일이 시작일보다 빠릅니다.");
  warnings.push(...sensitiveWarnings([i.content, i.notes, i.cooperation, i.place].join("\n")));
  return { text, warnings };
}
