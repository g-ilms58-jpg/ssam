"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Card, Chips, Field, SmallButton, Text, inputCls } from "@/components/ui";
import { useDepartments } from "@/lib/data";
import { TONES } from "@/lib/generators/message";

export default function MySettings() {
  const { supabase, profile, refreshProfile } = useAuth();
  const departments = useDepartments();
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [tone, setTone] = useState<(typeof TONES)[number]>("정중하게");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!profile) return;
    /* eslint-disable react-hooks/set-state-in-effect -- 프로필 값으로 폼 채우기 */
    setName(profile.name);
    setDepartment(profile.department);
    if ((TONES as readonly string[]).includes(profile.default_tone)) setTone(profile.default_tone as (typeof TONES)[number]);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [profile]);

  const save = async () => {
    if (!profile) return;
    const { error } = await supabase
      .from("profiles")
      .update({ name: name.trim(), department, default_tone: tone })
      .eq("id", profile.id);
    setMsg(error ? `저장 실패: ${error.message}` : "저장되었습니다.");
    if (!error) refreshProfile();
    setTimeout(() => setMsg(""), 3000);
  };

  return (
    <div className="max-w-xl">
      <Card title="내 정보">
        <Field label="이메일">
          <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">{profile?.email}</div>
        </Field>
        <Field label="이름" hint="양식을 공유하면 작성자로 표시됩니다.">
          <Text value={name} onChange={setName} placeholder="예: 홍길동" />
        </Field>
        <Field label="소속 부서">
          <select className={inputCls} value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">선택하세요</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
        </Field>
        <Field label="메시지 기본 문체">
          <Chips options={TONES} value={tone} onChange={setTone} />
        </Field>
        <div className="flex items-center gap-3">
          <SmallButton variant="primary" onClick={save}>저장</SmallButton>
          {msg && <span className="text-sm text-gray-500">{msg}</span>}
        </div>
      </Card>
    </div>
  );
}
