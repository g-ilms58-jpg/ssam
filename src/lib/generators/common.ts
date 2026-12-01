import { formatDate, type Attachment } from "@/lib/korean";

export type RelatedDoc = { name: string; number: string; date: string };

/** 관련 근거 표기: "문서명(문서번호, 2026. 3. 2.)" */
export function relatedLabel(d: RelatedDoc): string {
  const extra = [d.number.trim(), d.date ? formatDate(d.date, false) : ""].filter(Boolean).join(", ");
  return extra ? `${d.name.trim()}(${extra})` : d.name.trim();
}

export function validRelated(list: RelatedDoc[]) {
  return list.filter((d) => d.name.trim());
}

/** 관련 항목 줄: 1개면 "1. 관련: …", 여러 개면 하위 "가. …" */
export function relatedLines(list: RelatedDoc[]): string[] {
  const docs = validRelated(list);
  if (docs.length === 0) return [];
  if (docs.length === 1) return [`1. 관련: ${relatedLabel(docs[0])}`];
  return ["1. 관련", ...docs.map((d, i) => `  ${"가나다라마바사아자차"[i]}. ${relatedLabel(d)}`)];
}

export function validAttachments(list: Attachment[]) {
  return list.filter((a) => a.name.trim());
}

// g 플래그는 test() 사이에 상태가 남으므로 replaceAll 용으로만 사용
const RRN = /\d{6}\s*-\s*[1-4]\d{6}/;
const PHONE = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/;
const ACCOUNT = /\d{2,6}-\d{2,6}-\d{4,8}/;

/** 학생 개인정보·민감정보 입력 경고 */
export function sensitiveWarnings(text: string): string[] {
  const found: string[] = [];
  if (RRN.test(text)) found.push("주민등록번호로 보이는 값이");
  if (PHONE.test(text)) found.push("휴대전화 번호가");
  // 주민번호·전화번호를 뺀 나머지에서 계좌번호 형태를 찾는다
  const rest = text.replace(new RegExp(RRN, "g"), "").replace(new RegExp(PHONE, "g"), "");
  if (ACCOUNT.test(rest)) found.push("계좌번호로 보이는 값이");
  return found.map((f) => `${f} 포함되어 있습니다. 학생 개인정보나 민감 정보는 입력하지 마세요.`);
}
