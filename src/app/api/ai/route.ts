// AI 문서 도우미 API — API 키는 서버(환경변수)에만 있고, 브라우저에는 노출되지 않는다.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { sensitiveWarnings } from "@/lib/generators/common";
import {
  FillResult,
  HEAVY_TASKS,
  MAX_INPUT_CHARS,
  MODEL_HEAVY,
  MODEL_LIGHT,
  POLISH_MODES,
  PolishResult,
  RecommendResult,
  ReviewResult,
  RewriteResult,
  TitlesResult,
  type AiTask,
} from "@/lib/ai/schemas";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

// 환경변수로 바꿀 수 있음 (CLAUDE_MODEL_LIGHT / CLAUDE_MODEL_HEAVY)
const LIGHT = process.env.CLAUDE_MODEL_LIGHT || MODEL_LIGHT;
const HEAVY = process.env.CLAUDE_MODEL_HEAVY || MODEL_HEAVY;
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 40);

const BASE_RULES = `당신은 한국 중학교 교직원의 학교 행정 문서 작성을 돕는 도우미입니다.
지켜야 할 규칙:
- 입력에 없는 사실(문서번호, 날짜, 금액, 인원, 실적, 사람 이름, 기관명)을 절대 지어내지 마세요. 필요하면 ○○ 같은 빈칸으로 두세요.
- 학생 개인정보(이름, 연락처 등)를 새로 만들어 넣지 마세요.
- 한국 공문서 표기 규칙을 따르세요: 날짜는 "2026. 12. 1.(화)", 금액은 "금150,000원(금일십오만원)", 항목 번호는 1. → 가. → 1) → 가) 순서, 본문 끝은 "끝."으로 맺습니다.
- 원문의 항목 구조와 번호 체계를 유지하세요.
- 모든 답은 한국어로 합니다.`;

const POLISH_GUIDE: Record<(typeof POLISH_MODES)[number], string> = {
  "맞춤법 검사": "맞춤법, 띄어쓰기, 문장 부호만 바로잡으세요. 표현이나 내용은 바꾸지 마세요.",
  "문장 다듬기": "어색한 표현, 중복 표현, 지나치게 긴 문장을 자연스럽게 다듬으세요. 내용은 그대로 유지하세요.",
  요약: "핵심 내용(대상, 일시, 장소, 해야 할 일, 기한) 중심으로 원문의 1/3 이하 분량으로 요약하세요.",
  공문체로: "학교 공문서 문체(~하고자 합니다, ~바랍니다, 개조식 항목)로 바꾸세요.",
  개조식으로: "서술형 문장을 1. 가. 1) 체계의 개조식 항목으로 바꾸고, 문장 끝은 명사형(~함, ~예정)으로 맺으세요.",
  정중하게: "받는 사람에게 정중하고 따뜻한 문체로 바꾸세요. 내용은 그대로 유지하세요.",
};

type Spec = { system: string; user: string; schema: z.ZodType; effort: "low" | "medium"; maxTokens: number };

function specFor(t: AiTask, templatesJson?: string): Spec {
  switch (t.task) {
    case "polish":
      return {
        system: `${BASE_RULES}\n\n작업: ${POLISH_GUIDE[t.mode]}`,
        user: `다음 문서를 처리하세요.\n\n<문서>\n${t.text}\n</문서>`,
        schema: PolishResult,
        effort: "low",
        maxTokens: 8000,
      };
    case "rewrite":
      return {
        system: `${BASE_RULES}\n\n작업: 지난해 작성한 학교 문서를 올해 내용으로 고쳐 씁니다. 형식과 구조는 그대로 두고, '바뀐 내용'에 적힌 정보만 반영하세요. 바뀐 내용에 없는 날짜·금액·인원은 원문 값을 그대로 두지 말고 ○○로 비운 뒤 확인 목록에 넣으세요. 연도는 바뀐 내용 기준으로 고치세요.`,
        user: `<지난해 문서>\n${t.text}\n</지난해 문서>\n\n<바뀐 내용>\n${t.changes || "(없음)"}\n</바뀐 내용>`,
        schema: RewriteResult,
        effort: "medium",
        maxTokens: 8000,
      };
    case "review":
      return {
        system: `${BASE_RULES}\n\n작업: 결재 올리기 전 문서를 검토합니다. 필수 항목 누락(목적, 일시, 장소, 대상, 예산 근거 등), 날짜와 요일 불일치, 금액 계산·한글 표기 불일치, 항목 번호 체계 오류, 어색한 표현, 개인정보 포함 여부를 찾아 주세요. 문제가 없으면 issues를 비워 두세요. 사소한 취향 문제는 '제안'으로만 표시하세요.`,
        user: `<문서>\n${t.text}\n</문서>`,
        schema: ReviewResult,
        effort: "medium",
        maxTokens: 6000,
      };
    case "titles":
      return {
        system: `${BASE_RULES}\n\n작업: 문서 내용에 맞는 학교 문서 제목 후보를 3~5개 제안합니다. 공문 제목처럼 간결하게 (예: "2026학년도 과학 체험 캠프 운영 계획").`,
        user: `<문서>\n${t.text}\n</문서>`,
        schema: TitlesResult,
        effort: "low",
        maxTokens: 1500,
      };
    case "fill":
      return {
        system: `${BASE_RULES}\n\n작업: 교사가 자연어로 설명한 업무에서 문서 작성에 필요한 정보를 뽑아냅니다. 설명에 없는 항목은 빈 문자열로 두고 notes에 적으세요. "다음 주 화요일" 같은 상대 날짜는 오늘 날짜를 기준으로 계산하세요. 예산·금액은 뽑지 마세요.`,
        user: `오늘 날짜: ${t.today}\n\n<설명>\n${t.prompt}\n</설명>`,
        schema: FillResult,
        effort: "low",
        maxTokens: 2000,
      };
    case "recommend":
      return {
        system: `${BASE_RULES}\n\n작업: 교사가 하려는 업무에 가장 알맞은 공용 양식을 목록에서 최대 3개 고릅니다. 목록에 있는 id만 쓰세요. 알맞은 양식이 없으면 picks를 비워 두세요.`,
        user: `<하려는 업무>\n${t.need}\n</하려는 업무>\n\n<양식 목록 (JSON)>\n${templatesJson ?? "[]"}\n</양식 목록>`,
        schema: RecommendResult,
        effort: "low",
        maxTokens: 1500,
      };
  }
}

function inputText(t: AiTask) {
  switch (t.task) {
    case "fill":
      return t.prompt;
    case "recommend":
      return t.need;
    case "rewrite":
      return `${t.text}\n${t.changes}`;
    default:
      return t.text;
  }
}

/** 한국 시간 오늘 0시 (서버는 UTC로 동작) */
function kstDayStart() {
  const KST = 9 * 60 * 60 * 1000;
  const now = Date.now() + KST;
  return new Date(now - (now % 86400000) - KST).toISOString();
}

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  // 1) 로그인·권한 확인
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "로그인이 필요합니다.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile || profile.role === "pending") return fail(403, "승인된 교직원만 사용할 수 있습니다.");

  if (!process.env.ANTHROPIC_API_KEY) return fail(503, "AI 기능이 아직 설정되지 않았습니다. 관리자에게 문의하세요.");

  // 2) 요청 확인
  let body: AiTask;
  try {
    body = (await request.json()) as AiTask;
  } catch {
    return fail(400, "잘못된 요청입니다.");
  }
  const validTasks = ["polish", "rewrite", "review", "titles", "fill", "recommend"];
  if (!validTasks.includes(body?.task)) return fail(400, "알 수 없는 작업입니다.");
  if (body.task === "polish" && !POLISH_MODES.includes(body.mode)) return fail(400, "알 수 없는 다듬기 방식입니다.");
  const text = inputText(body) ?? "";
  if (!text.trim()) return fail(400, "내용을 입력하세요.");
  if (text.length > MAX_INPUT_CHARS) return fail(400, `한 번에 ${MAX_INPUT_CHARS.toLocaleString()}자까지 보낼 수 있습니다.`);

  // 3) 민감 정보는 외부(AI)로 보내지 않음
  const sensitive = sensitiveWarnings(text);
  if (sensitive.length) return fail(400, `${sensitive[0]} 해당 부분을 지운 뒤 다시 시도하세요.`);

  // 4) 하루 사용량 제한
  const { count } = await supabase
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", kstDayStart());
  if ((count ?? 0) >= DAILY_LIMIT) return fail(429, `오늘 AI 사용 횟수(${DAILY_LIMIT}회)를 모두 썼습니다. 내일 다시 이용해 주세요.`);

  // 양식 추천: 공개 양식 목록을 RLS가 적용된 상태로 가져온다
  let templatesJson: string | undefined;
  if (body.task === "recommend") {
    const { data } = await supabase
      .from("templates")
      .select("id, title, doc_type, department, description, tags")
      .eq("status", "public")
      .order("use_count", { ascending: false })
      .limit(150);
    if (!data?.length) return NextResponse.json({ result: { picks: [], advice: "아직 공용 자료실에 공개된 양식이 없습니다." }, remaining: DAILY_LIMIT - (count ?? 0) });
    templatesJson = JSON.stringify(data);
  }

  // 5) Claude 호출 (구조화된 응답)
  const spec = specFor(body, templatesJson);
  const model = HEAVY_TASKS.includes(body.task) ? HEAVY : LIGHT;
  // 안전 분류기 거부 시 서버 측 대체 모델 (Haiku에는 이 기능이 없음)
  const fallback = model.startsWith("claude-haiku")
    ? {}
    : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };
  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: spec.maxTokens,
      ...fallback,
      system: spec.system,
      messages: [{ role: "user", content: spec.user }],
      output_config: { effort: spec.effort, format: betaZodOutputFormat(spec.schema) },
    });

    await supabase.from("ai_usage").insert({
      task: body.task,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
    });

    if (response.stop_reason === "refusal") return fail(422, "AI가 이 요청을 처리하지 않았습니다. 내용을 바꿔 다시 시도하세요.");
    if (response.stop_reason === "max_tokens") return fail(422, "문서가 너무 길어 결과가 잘렸습니다. 나눠서 요청하세요.");
    if (!response.parsed_output) return fail(502, "AI 응답을 해석하지 못했습니다. 다시 시도하세요.");

    let result = response.parsed_output as Record<string, unknown>;
    if (body.task === "recommend" && templatesJson) {
      // 목록에 없는 id는 버린다
      const ids = new Set((JSON.parse(templatesJson) as { id: string }[]).map((x) => x.id));
      const r = result as z.infer<typeof RecommendResult>;
      result = { ...r, picks: r.picks.filter((p) => ids.has(p.id)) };
    }
    return NextResponse.json({ result, remaining: DAILY_LIMIT - (count ?? 0) - 1 });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return fail(429, "AI 요청이 많습니다. 잠시 후 다시 시도하세요.");
    if (error instanceof Anthropic.AuthenticationError) return fail(503, "AI 키 설정에 문제가 있습니다. 관리자에게 문의하세요.");
    if (error instanceof Anthropic.BadRequestError) return fail(400, "AI 요청 형식에 문제가 있습니다.");
    if (error instanceof Anthropic.APIError) return fail(502, `AI 서버 오류(${error.status})입니다. 잠시 후 다시 시도하세요.`);
    return fail(500, "AI 처리 중 오류가 발생했습니다.");
  }
}

/** 오늘 남은 사용 횟수 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "로그인이 필요합니다.");
  const { count } = await supabase
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", kstDayStart());
  return NextResponse.json({ enabled: !!process.env.ANTHROPIC_API_KEY, limit: DAILY_LIMIT, remaining: Math.max(0, DAILY_LIMIT - (count ?? 0)) });
}
