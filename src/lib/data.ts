"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { Department, DocType } from "./types";

/** 검색어를 PostgREST 필터에 안전하게 넣기 위해 특수문자 제거 */
export function cleanQuery(q: string) {
  return q.replace(/[,()%*\\"'.:]/g, " ").trim();
}

export function formatDateTime(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function useDepartments() {
  const { supabase } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  useEffect(() => {
    supabase
      .from("departments")
      .select("*")
      .order("sort")
      .then(({ data }) => setDepartments((data as Department[]) ?? []));
  }, [supabase]);
  return departments;
}

/** 관리자가 '학교·부서 설정'에 넣은 학교 이름 */
export function useSchoolName() {
  const { supabase } = useAuth();
  const [name, setName] = useState("");
  useEffect(() => {
    supabase
      .from("app_settings")
      .select("school_name")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => setName((data?.school_name as string) ?? ""));
  }, [supabase]);
  return name;
}

const NEW_TEMPLATE_KEY = "ssam:new-template";

export type TemplateDraft = { doc_type: DocType; title: string; body: string; content: Record<string, unknown> | null };

/** 작성 화면 → 양식 등록 화면으로 내용 넘기기 */
export function stashTemplateDraft(draft: TemplateDraft) {
  try {
    sessionStorage.setItem(NEW_TEMPLATE_KEY, JSON.stringify(draft));
  } catch {}
}

export function takeTemplateDraft(): TemplateDraft | null {
  try {
    const raw = sessionStorage.getItem(NEW_TEMPLATE_KEY);
    sessionStorage.removeItem(NEW_TEMPLATE_KEY);
    return raw ? (JSON.parse(raw) as TemplateDraft) : null;
  } catch {
    return null;
  }
}
