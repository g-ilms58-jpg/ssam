"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export function useFavorites() {
  const { supabase, user } = useAuth();
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    supabase
      .from("favorites")
      .select("template_id")
      .then(({ data }) => setIds(new Set((data ?? []).map((r) => r.template_id as string))));
  }, [supabase, user]);

  const toggle = useCallback(
    async (templateId: string) => {
      const on = ids.has(templateId);
      setIds((prev) => {
        const next = new Set(prev);
        if (on) next.delete(templateId);
        else next.add(templateId);
        return next;
      });
      const { error } = on
        ? await supabase.from("favorites").delete().eq("template_id", templateId)
        : await supabase.from("favorites").insert({ template_id: templateId });
      if (error) {
        // 실패하면 원래대로 되돌림
        setIds((prev) => {
          const next = new Set(prev);
          if (on) next.add(templateId);
          else next.delete(templateId);
          return next;
        });
        alert(`즐겨찾기를 바꾸지 못했습니다: ${error.message}`);
      }
    },
    [ids, supabase],
  );

  return { ids, toggle };
}
