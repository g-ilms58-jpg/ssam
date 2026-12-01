"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { SmallButton, inputCls } from "@/components/ui";
import { HEAVY_TASKS, MODEL_HEAVY, MODEL_LIGHT, PRICE, type AiTask } from "@/lib/ai/schemas";
import { formatDateTime } from "@/lib/data";
import type { Profile, Role } from "@/lib/types";

const ROLE_LABEL: Record<Role, string> = { pending: "승인 대기", member: "교직원", admin: "관리자" };
const ROLE_STYLE: Record<Role, string> = {
  pending: "bg-amber-100 text-amber-700",
  member: "bg-green-100 text-green-700",
  admin: "bg-brand-100 text-brand-700",
};

export default function AdminUsers() {
  const { supabase, profile: me } = useAuth();
  const [users, setUsers] = useState<Profile[] | null>(null);
  const [q, setQ] = useState("");
  const [stats, setStats] = useState({ publicTemplates: 0, pendingTemplates: 0, aiCalls: 0, aiWon: 0 });

  const load = useCallback(async () => {
    const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    setUsers((data as Profile[]) ?? []);
    const [pub, pen] = await Promise.all(
      (["public", "pending"] as const).map((s) =>
        supabase.from("templates").select("id", { count: "exact", head: true }).eq("status", s),
      ),
    );
    // 이번 달 AI 사용량 (토큰 수만 기록되며 문서 내용은 저장하지 않음)
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const { data: usage } = await supabase
      .from("ai_usage")
      .select("task, input_tokens, output_tokens")
      .gte("created_at", monthStart.toISOString())
      .limit(10000);
    const rows = (usage ?? []) as { task: AiTask["task"]; input_tokens: number; output_tokens: number }[];
    // 작업별 모델 단가로 어림 (1달러 = 1,400원)
    const usd = rows.reduce((s, r) => {
      const [inp, out] = PRICE[HEAVY_TASKS.includes(r.task) ? MODEL_HEAVY : MODEL_LIGHT];
      return s + (r.input_tokens * inp + r.output_tokens * out) / 1_000_000;
    }, 0);
    setStats({ publicTemplates: pub.count ?? 0, pendingTemplates: pen.count ?? 0, aiCalls: rows.length, aiWon: Math.round(usd * 1400) });
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 데이터 불러오기
    load();
  }, [load]);

  const setRole = async (u: Profile, role: Role) => {
    const msg =
      role === "admin"
        ? `${u.name || u.email}님을 관리자로 지정할까요? 양식 승인과 사용자 관리 권한이 생깁니다.`
        : role === "pending"
          ? `${u.name || u.email}님의 접근을 차단할까요? 다시 승인하기 전까지 사용할 수 없습니다.`
          : null;
    if (msg && !confirm(msg)) return;
    const { error } = await supabase.rpc("set_user_role", { target: u.id, new_role: role });
    if (error) alert(error.message);
    load();
  };

  if (users === null) return <p className="text-sm text-gray-400">불러오는 중…</p>;
  const w = q.trim().toLowerCase();
  const shown = users.filter((u) => !w || `${u.name} ${u.email} ${u.department}`.toLowerCase().includes(w));
  const count = (r: Role) => users.filter((u) => u.role === r).length;

  return (
    <div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {[
          ["전체 사용자", users.length],
          ["승인 대기", count("pending")],
          ["관리자", count("admin")],
          ["공개 양식", stats.publicTemplates],
          ["승인 대기 양식", stats.pendingTemplates],
          ["이번 달 AI 사용", `${stats.aiCalls}회`],
          ["AI 예상 비용(월)", `약 ${stats.aiWon.toLocaleString()}원`],
        ].map(([label, n]) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="text-xs text-gray-500">{label}</div>
            <div className="mt-1 text-2xl font-bold">{n}</div>
          </div>
        ))}
      </div>

      <input className={`${inputCls} mb-4`} placeholder="이름, 이메일, 부서로 검색" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-gray-500">
            <tr>
              <th className="px-4 py-2">이름 / 이메일</th>
              <th className="px-4 py-2">부서</th>
              <th className="px-4 py-2">권한</th>
              <th className="px-4 py-2">가입일</th>
              <th className="px-4 py-2 text-right">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">{u.name || "—"}</div>
                  <div className="text-xs text-gray-500">{u.email}</div>
                </td>
                <td className="px-4 py-3 text-gray-600">{u.department || "—"}</td>
                <td className="px-4 py-3">
                  <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${ROLE_STYLE[u.role]}`}>{ROLE_LABEL[u.role]}</span>
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">{formatDateTime(u.created_at)}</td>
                <td className="px-4 py-3">
                  {u.id === me?.id ? (
                    <div className="text-right text-xs text-gray-400">본인</div>
                  ) : (
                    <div className="flex justify-end gap-1.5">
                      {u.role === "pending" && <SmallButton variant="primary" onClick={() => setRole(u, "member")}>승인</SmallButton>}
                      {u.role === "member" && <SmallButton onClick={() => setRole(u, "admin")}>관리자 지정</SmallButton>}
                      {u.role === "admin" && <SmallButton onClick={() => setRole(u, "member")}>관리자 해제</SmallButton>}
                      {u.role !== "pending" && <SmallButton variant="danger" onClick={() => setRole(u, "pending")}>접근 차단</SmallButton>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
