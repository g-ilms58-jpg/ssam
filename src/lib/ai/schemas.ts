// AI 요청·응답 형식 (서버와 화면이 함께 사용)
import { z } from "zod";

export const POLISH_MODES = ["맞춤법 검사", "문장 다듬기", "요약", "공문체로", "개조식으로", "정중하게"] as const;
export type PolishMode = (typeof POLISH_MODES)[number];

export const PolishResult = z.object({
  result: z.string().describe("다듬은 결과 문서 전체"),
  changes: z.array(z.string()).describe("무엇을 왜 바꿨는지 짧은 설명 목록 (최대 10개)"),
});

export const RewriteResult = z.object({
  result: z.string().describe("올해 내용으로 고쳐 쓴 문서 전체"),
  checkItems: z.array(z.string()).describe("사람이 반드시 확인해야 할 부분 (날짜, 금액, 문서번호, 이름 등)"),
});

export const ReviewResult = z.object({
  summary: z.string().describe("전체 평가 한두 문장"),
  issues: z.array(
    z.object({
      level: z.enum(["오류", "주의", "제안"]),
      where: z.string().describe("해당 부분 원문 일부"),
      problem: z.string(),
      suggestion: z.string(),
    }),
  ),
});

export const TitlesResult = z.object({
  titles: z.array(z.string()).describe("문서 제목 후보 3~5개"),
});

export const FillResult = z.object({
  subject: z.string().describe("업무명. 없으면 빈 문자열"),
  purpose: z.string(),
  date: z.string().describe("시작일 YYYY-MM-DD. 언급 없으면 빈 문자열"),
  endDate: z.string().describe("종료일 YYYY-MM-DD. 하루 행사거나 언급 없으면 빈 문자열"),
  startTime: z.string().describe("HH:MM 24시간. 없으면 빈 문자열"),
  endTime: z.string(),
  place: z.string(),
  target: z.string(),
  manager: z.string(),
  contact: z.string(),
  outputs: z.array(z.enum(["draft", "plan", "purchase", "staff", "student", "letter"])).describe("필요해 보이는 문서 종류"),
  notes: z.array(z.string()).describe("입력에 없어서 비워 둔 항목이나 확인할 점"),
});

export const RecommendResult = z.object({
  picks: z.array(z.object({ id: z.string(), reason: z.string() })).describe("가장 알맞은 양식 최대 3개"),
  advice: z.string().describe("알맞은 양식이 없을 때 어느 작성 메뉴를 쓰면 되는지 한 문장"),
});

export type AiTask =
  | { task: "polish"; mode: PolishMode; text: string }
  | { task: "rewrite"; text: string; changes: string }
  | { task: "review"; text: string }
  | { task: "titles"; text: string }
  | { task: "fill"; prompt: string; today: string }
  | { task: "recommend"; need: string };

export type AiResult = {
  polish: z.infer<typeof PolishResult>;
  rewrite: z.infer<typeof RewriteResult>;
  review: z.infer<typeof ReviewResult>;
  titles: z.infer<typeof TitlesResult>;
  fill: z.infer<typeof FillResult>;
  recommend: z.infer<typeof RecommendResult>;
};

export const MAX_INPUT_CHARS = 12000;

// 비용 절감: 간단한 작업은 Haiku, 정확성이 중요한 검토·재작성은 Sonnet
export const MODEL_LIGHT = "claude-haiku-5-5";
export const MODEL_HEAVY = "claude-sonnet-5-5";
export const HEAVY_TASKS: AiTask["task"][] = ["review", "rewrite"];

/** 100만 토큰당 달러 (입력, 출력) — 관리자 화면 비용 어림용 */
export const PRICE: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-sonnet-5-5": [2, 10],
  "claude-opus-5-5": [4, 20],
};
