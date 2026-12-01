// 공문서 작성에 쓰는 규칙 기반 유틸리티 (AI 없이 정확하게 처리)

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026-12-01" → Date (로컬 기준). 잘못된 값이면 null */
export function parseDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

/** 요일 한 글자: "화" */
export function weekdayOf(value: string): string {
  const d = parseDate(value);
  return d ? WEEKDAYS[d.getDay()] : "";
}

/** 공문서 날짜 표기: "2026. 12. 1.(화)" (요일 생략 가능) */
export function formatDate(value: string, withDay = true): string {
  const d = parseDate(value);
  if (!d) return value;
  const base = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
  return withDay ? `${base}(${WEEKDAYS[d.getDay()]})` : base;
}

/** "14:00" → "14:00" 그대로, 빈 값은 "" */
function cleanTime(t: string) {
  return /^\d{1,2}:\d{2}$/.test(t.trim()) ? t.trim() : "";
}

/**
 * 일시 표기
 * - 같은 날: "2026. 12. 1.(화) 14:00~16:00"
 * - 기간: "2026. 12. 1.(화) ~ 12. 3.(목)"
 */
export function formatSchedule(start: string, end = "", startTime = "", endTime = ""): string {
  if (!parseDate(start)) return "";
  const st = cleanTime(startTime);
  const et = cleanTime(endTime);
  const time = st && et ? ` ${st}~${et}` : st ? ` ${st}` : "";
  if (!end || end === start || !parseDate(end)) return `${formatDate(start)}${time}`;
  const s = parseDate(start)!;
  const e = parseDate(end)!;
  const endText =
    s.getFullYear() === e.getFullYear()
      ? `${e.getMonth() + 1}. ${e.getDate()}.(${WEEKDAYS[e.getDay()]})`
      : formatDate(end);
  return `${formatDate(start)} ~ ${endText}${time}`;
}

const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const SMALL_UNITS = ["", "십", "백", "천"];
const BIG_UNITS = ["", "만", "억", "조"];

/** 150000 → "일십오만" (공문서 관례: 십·백·천 앞의 '일'도 표기) */
export function numberToKorean(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "";
  n = Math.floor(n);
  if (n === 0) return "영";
  let result = "";
  let group = 0;
  while (n > 0) {
    const chunk = n % 10000;
    if (chunk > 0) {
      let text = "";
      let c = chunk;
      for (let i = 0; i < 4 && c > 0; i++) {
        const digit = c % 10;
        if (digit > 0) text = DIGITS[digit] + SMALL_UNITS[i] + text;
        c = Math.floor(c / 10);
      }
      result = text + BIG_UNITS[group] + result;
    }
    n = Math.floor(n / 10000);
    group++;
  }
  return result;
}

/** 1234567 → "1,234,567" */
export function formatNumber(n: number): string {
  return Math.floor(n || 0).toLocaleString("ko-KR");
}

/** 150000 → "금150,000원(금일십오만원)" */
export function formatAmount(n: number): string {
  if (!n || n <= 0) return "";
  return `금${formatNumber(n)}원(금${numberToKorean(n)}원)`;
}

/** 입력 문자열에서 숫자만 추출: "15,000원" → 15000 */
export function toNumber(value: string | number): number {
  if (typeof value === "number") return value;
  const n = Number(String(value).replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** 마지막 글자에 받침이 있는지 */
export function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  // 숫자·영문 끝: 읽는 소리 기준 (0,1,3,6,7,8 / l,m,n,r 등은 받침)
  if (/[013678]$/.test(ch)) return true;
  if (/[lmnrLMNR]$/.test(ch)) return true;
  return false;
}

/** 조사 붙이기: josa("협의회", "을/를") → "협의회를" */
export function josa(word: string, pair: "을/를" | "이/가" | "은/는" | "과/와" | "으로/로"): string {
  const w = word.trim();
  if (!w) return w;
  const [withB, withoutB] = pair.split("/");
  if (pair === "으로/로") {
    const code = w.slice(-1).charCodeAt(0);
    const isRieul = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 === 8;
    return w + (hasBatchim(w) && !isRieul ? withB : withoutB);
  }
  return w + (hasBatchim(w) ? withB : withoutB);
}

// 공문서 항목 번호 체계: 1. → 가. → 1) → 가) → (1) → (가)
const HANGUL_MARKS = ["가", "나", "다", "라", "마", "바", "사", "아", "자", "차", "카", "타", "파", "하"];

export function itemMark(level: number, index: number): string {
  const h = HANGUL_MARKS[index] ?? String(index + 1);
  const n = String(index + 1);
  switch (level) {
    case 0: return `${n}.`;
    case 1: return `${h}.`;
    case 2: return `${n})`;
    case 3: return `${h})`;
    case 4: return `(${n})`;
    default: return `(${h})`;
  }
}

/** 단계별 들여쓰기 (공백 2칸 단위) */
export function indent(level: number): string {
  return "  ".repeat(level);
}

export type Item = { text: string; children?: Item[] };

/** 계층 항목 → 번호가 자동으로 붙은 텍스트 줄 목록 */
export function renderItems(items: Item[], level = 0): string[] {
  const lines: string[] = [];
  items
    .filter((it) => it.text.trim() || it.children?.length)
    .forEach((it, i) => {
      lines.push(`${indent(level)}${itemMark(level, i)} ${it.text}`.trimEnd());
      if (it.children?.length) lines.push(...renderItems(it.children, level + 1));
    });
  return lines;
}

export type Attachment = { name: string; copies: number };

/**
 * 붙임 표기
 * - 1개: "붙임  계획서 1부.  끝."
 * - 여러 개: "붙임  1. 계획서 1부.\n      2. 명단 1부.  끝."
 */
export function renderAttachments(list: Attachment[]): string {
  const valid = list.filter((a) => a.name.trim());
  if (valid.length === 0) return "";
  const label = (a: Attachment) => `${a.name.trim()} ${Math.max(1, a.copies || 1)}부.`;
  if (valid.length === 1) return `붙임  ${label(valid[0])}  끝.`;
  return valid
    .map((a, i) => `${i === 0 ? "붙임  " : "      "}${i + 1}. ${label(a)}${i === valid.length - 1 ? "  끝." : ""}`)
    .join("\n");
}

/** 본문 끝에 "  끝." 붙이기 (붙임이 없을 때) */
export function appendEnd(text: string): string {
  return text.replace(/\s+$/, "") + "  끝.";
}
