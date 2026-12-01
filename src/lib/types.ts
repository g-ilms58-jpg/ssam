export type Role = "pending" | "member" | "admin";
export type TemplateStatus = "private" | "pending" | "public" | "rejected";
export type DocType = "message" | "draft" | "purchase" | "plan" | "report" | "letter" | "meeting" | "other";

export const DOC_TYPE_LABEL: Record<DocType, string> = {
  message: "메시지",
  draft: "내부결재 기안",
  purchase: "물품 구입 품의",
  plan: "운영계획서",
  report: "결과보고서",
  letter: "가정통신문",
  meeting: "협의회 문서",
  other: "기타 문서",
};

/** 문서 유형별 작성 화면 경로 */
export const DOC_TYPE_PATH: Partial<Record<DocType, string>> = {
  message: "/message",
  draft: "/draft",
  purchase: "/purchase",
  plan: "/plan",
  report: "/report",
  letter: "/letter",
  meeting: "/meeting",
};

export const STATUS_LABEL: Record<TemplateStatus, string> = {
  private: "나만 사용",
  pending: "승인 대기",
  public: "공개",
  rejected: "반려",
};

export type Profile = {
  id: string;
  email: string;
  name: string;
  department: string;
  role: Role;
  default_tone: string;
  created_at: string;
};

export type Template = {
  id: string;
  owner_id: string;
  author_name: string;
  title: string;
  doc_type: DocType;
  department: string;
  tags: string[];
  description: string;
  body: string;
  content: Record<string, unknown> | null;
  status: TemplateStatus;
  reject_reason: string;
  version: number;
  use_count: number;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
};

export type DocumentRow = {
  id: string;
  owner_id: string;
  doc_type: DocType;
  title: string;
  body: string;
  content: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type Department = { id: number; name: string; sort: number };
