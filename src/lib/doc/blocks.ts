// 문서 구조(블록) — 화면 텍스트, TXT, DOCX를 한 가지 구조에서 만들어 낸다
import { indent, itemMark } from "@/lib/korean";

export type Block =
  | { t: "title"; text: string } // 문서 제목 (가운데, 크게)
  | { t: "heading"; text: string } // 대항목: "1. 추진 목적"
  | { t: "line"; text: string; level?: number } // 일반 줄 (level = 들여쓰기 단계)
  | { t: "table"; head: string[]; rows: string[][]; level?: number }
  | { t: "photos"; count: number; captions?: string[] } // 활동 사진 자리
  | { t: "center"; text: string; bold?: boolean }
  | { t: "right"; text: string; bold?: boolean }
  | { t: "cut" } // 절취선
  | { t: "blank" };

/** 표를 텍스트로: 각 칸 너비를 맞춰 | 로 구분 */
function tableToText(head: string[], rows: string[][], level = 0): string[] {
  const all = [head, ...rows];
  const width = (s: string) => [...s].reduce((w, ch) => w + (/[ᄀ-ᇿ─-➿⺀-ￜ]/.test(ch) ? 2 : 1), 0);
  const cols = head.map((_, c) => Math.max(...all.map((r) => width(r[c] ?? ""))));
  const pad = (s: string, w: number) => s + " ".repeat(Math.max(0, w - width(s)));
  const line = (r: string[]) => indent(level) + "| " + cols.map((w, c) => pad(r[c] ?? "", w)).join(" | ") + " |";
  const sep = indent(level) + "|" + cols.map((w) => "-".repeat(w + 2)).join("|") + "|";
  return [line(head), sep, ...rows.map(line)];
}

export function blocksToText(blocks: Block[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.t) {
      case "title":
        out.push(b.text, "");
        break;
      case "heading":
        if (out.length && out[out.length - 1] !== "") out.push("");
        out.push(b.text);
        break;
      case "line":
        out.push(indent(b.level ?? 0) + b.text);
        break;
      case "table":
        out.push(...tableToText(b.head, b.rows, b.level ?? 0));
        break;
      case "photos":
        out.push(
          Array.from({ length: b.count }, (_, i) => `[사진 ${i + 1}${b.captions?.[i] ? `: ${b.captions[i]}` : ""}]`).join("  "),
        );
        break;
      case "center":
      case "right":
        out.push(b.text);
        break;
      case "cut":
        out.push("", "✂ - - - - - - - - - - - - 절 취 선 - - - - - - - - - - - -", "");
        break;
      case "blank":
        out.push("");
        break;
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** 일반 텍스트(기안문·메시지 등) → 블록. 첫 줄이 "제목: …"이면 제목으로 */
export function textToBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const blocks: Block[] = [];
  lines.forEach((raw, i) => {
    if (i === 0 && raw.startsWith("제목: ")) {
      blocks.push({ t: "title", text: raw.slice(4).trim() });
      return;
    }
    if (!raw.trim()) {
      blocks.push({ t: "blank" });
      return;
    }
    const spaces = raw.length - raw.trimStart().length;
    blocks.push({ t: "line", text: raw.trimStart(), level: Math.floor(spaces / 2) });
  });
  // 제목 바로 다음의 빈 줄은 생략
  if (blocks[0]?.t === "title" && blocks[1]?.t === "blank") blocks.splice(1, 1);
  return blocks;
}

/**
 * 여러 줄 입력 → 번호 붙은 줄
 * "-"로 시작하거나 들여쓴 줄은 바로 위 항목의 하위 항목이 된다.
 * level: 첫 단계 번호 수준 (1 = 가., 2 = 1))
 */
export function listBlocks(text: string, level = 1): Block[] {
  const lines = text.split("\n").filter((l) => l.trim());
  const blocks: Block[] = [];
  let top = 0;
  let sub = 0;
  for (const l of lines) {
    const isChild = /^\s+|^\s*[-·•]/.test(l) && top > 0;
    const body = l.trim().replace(/^[-·•]\s*/, "");
    if (isChild) {
      blocks.push({ t: "line", text: `${itemMark(level + 1, sub)} ${body}`, level: level + 1 });
      sub++;
    } else {
      blocks.push({ t: "line", text: `${itemMark(level, top)} ${body}`, level });
      top++;
      sub = 0;
    }
  }
  return blocks;
}

/** "가. 일시: …" 식의 라벨 항목 목록 (빈 값은 건너뜀) */
export function labeledBlocks(pairs: [string, string][], level = 1): Block[] {
  return pairs
    .filter(([, v]) => v.trim())
    .map(([k, v], i) => ({ t: "line" as const, text: `${itemMark(level, i)} ${k}: ${v.trim()}`, level }));
}

/** 선택된 대항목에 1. 2. 3. 순서대로 번호 매기기 */
export function numberedSections(sections: { title: string; body: Block[] }[]): Block[] {
  const out: Block[] = [];
  sections
    .filter((s) => s.body.length > 0)
    .forEach((s, i) => {
      out.push({ t: "heading", text: `${i + 1}. ${s.title}` });
      out.push(...s.body);
    });
  return out;
}
