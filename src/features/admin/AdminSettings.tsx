"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Card, Field, SmallButton, Text, inputCls } from "@/components/ui";
import type { Department } from "@/lib/types";

export default function AdminSettings() {
  const { supabase } = useAuth();
  const [schoolName, setSchoolName] = useState("");
  const [domains, setDomains] = useState("");
  const [saved, setSaved] = useState("");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newDept, setNewDept] = useState("");

  const loadDepartments = useCallback(async () => {
    const { data } = await supabase.from("departments").select("*").order("sort");
    setDepartments((data as Department[]) ?? []);
  }, [supabase]);

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setSchoolName(data.school_name ?? "");
        setDomains(((data.allowed_domains as string[]) ?? []).join(", "));
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 데이터 불러오기
    loadDepartments();
  }, [supabase, loadDepartments]);

  const saveSettings = async () => {
    const list = domains
      .split(/[,\s]+/)
      .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
      .filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d));
    const { error } = await supabase
      .from("app_settings")
      .update({ school_name: schoolName.trim(), allowed_domains: list })
      .eq("id", 1);
    setDomains(list.join(", "));
    setSaved(error ? `저장 실패: ${error.message}` : "저장되었습니다.");
    setTimeout(() => setSaved(""), 3000);
  };

  const addDept = async () => {
    const name = newDept.trim();
    if (!name) return;
    const sort = Math.max(0, ...departments.filter((d) => d.sort < 99).map((d) => d.sort)) + 1;
    const { error } = await supabase.from("departments").insert({ name, sort });
    if (error) alert(error.message.includes("duplicate") ? "이미 있는 부서입니다." : error.message);
    setNewDept("");
    loadDepartments();
  };
  const removeDept = async (d: Department) => {
    if (!confirm(`'${d.name}' 부서를 목록에서 삭제할까요? 이미 등록된 양식의 부서 표시는 그대로 남습니다.`)) return;
    await supabase.from("departments").delete().eq("id", d.id);
    loadDepartments();
  };
  const move = async (i: number, dir: -1 | 1) => {
    const a = departments[i];
    const b = departments[i + dir];
    if (!a || !b) return;
    await Promise.all([
      supabase.from("departments").update({ sort: b.sort }).eq("id", a.id),
      supabase.from("departments").update({ sort: a.sort }).eq("id", b.id),
    ]);
    loadDepartments();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="학교 설정">
        <Field label="학교 이름">
          <Text value={schoolName} onChange={setSchoolName} placeholder="예: ○○중학교" />
        </Field>
        <Field
          label="자동 승인 메일 도메인"
          hint="이 도메인의 Google 계정은 가입 즉시 사용할 수 있습니다. 그 외 계정은 사용자 관리에서 승인해야 합니다. 여러 개는 쉼표로 구분하세요."
        >
          <Text value={domains} onChange={setDomains} placeholder="예: school.go.kr" />
        </Field>
        <div className="flex items-center gap-3">
          <SmallButton variant="primary" onClick={saveSettings}>저장</SmallButton>
          {saved && <span className="text-sm text-gray-500">{saved}</span>}
        </div>
      </Card>

      <Card title="부서 관리">
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="새 부서 이름"
            value={newDept}
            onChange={(e) => setNewDept(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addDept()}
          />
          <SmallButton variant="primary" onClick={addDept}>추가</SmallButton>
        </div>
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {departments.map((d, i) => (
            <li key={d.id} className="flex items-center justify-between px-3 py-2 text-sm">
              {d.name}
              <span className="flex gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" aria-label="위로">▲</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === departments.length - 1} className="px-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" aria-label="아래로">▼</button>
                <button type="button" onClick={() => removeDept(d)} className="ml-2 text-xs text-gray-400 hover:text-red-500">삭제</button>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
