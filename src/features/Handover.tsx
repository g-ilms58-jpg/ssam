"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Modal from "@/components/Modal";
import { Field, SmallButton, Text, TextArea, inputCls } from "@/components/ui";
import { cleanQuery, formatDateTime, useDepartments } from "@/lib/data";
import { sensitiveWarnings } from "@/lib/generators/common";

type Note = {
  id: string;
  owner_id: string;
  author_name: string;
  department: string;
  title: string;
  timing: string;
  body: string;
  links: string;
  updated_at: string;
};

const TIMINGS = ["수시", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월", "1월", "2월", "학기 초", "학기 말"];
const emptyNote = { department: "", title: "", timing: "", body: "", links: "" };

function NoteEditor({ note, onClose, onSaved }: { note: Partial<Note> | null; onClose: () => void; onSaved: () => void }) {
  const { supabase, profile } = useAuth();
  const departments = useDepartments();
  const [v, setV] = useState({ ...emptyNote, department: profile?.department ?? "", ...note });
  const [error, setError] = useState("");
  const warnings = sensitiveWarnings(`${v.body}\n${v.links}`);
  const set = (k: keyof typeof emptyNote) => (val: string) => setV((p) => ({ ...p, [k]: val }));

  const save = async () => {
    if (!v.title.trim()) return setError("업무명을 입력하세요.");
    const row = { department: v.department, title: v.title.trim(), timing: v.timing, body: v.body, links: v.links };
    const { error } = note?.id
      ? await supabase.from("handover_notes").update(row).eq("id", note.id)
      : await supabase.from("handover_notes").insert(row);
    if (error) return setError(`저장하지 못했습니다: ${error.message}`);
    onSaved();
  };

  return (
    <Modal
      title={note?.id ? "업무 기록 수정" : "업무 기록 추가"}
      onClose={onClose}
      footer={
        <>
          {error && <span className="mr-auto text-sm text-red-500">{error}</span>}
          <SmallButton onClick={onClose}>취소</SmallButton>
          <SmallButton variant="primary" onClick={save}>저장</SmallButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="부서">
            <select className={inputCls} value={v.department} onChange={(e) => set("department")(e.target.value)}>
              <option value="">선택</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </Field>
          <Field label="시기">
            <select className={inputCls} value={v.timing} onChange={(e) => set("timing")(e.target.value)}>
              <option value="">선택</option>
              {TIMINGS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="업무명" required>
          <Text value={v.title} onChange={set("title")} placeholder="예: 과학의 날 행사 운영" />
        </Field>
        <Field label="업무 순서·작성 방법·유의사항" hint="후임자가 그대로 따라 할 수 있게 순서대로 적어 주세요.">
          <TextArea
            value={v.body}
            onChange={set("body")}
            rows={8}
            placeholder={"1. 2월 말: 운영 계획 기안 (전년도 문서 복제)\n2. 3월 첫 주: 가정통신문 발송\n3. 행사 2주 전: 물품 품의\n※ 예산 과목은 '과학교육 운영'으로 집행"}
          />
        </Field>
        <Field label="관련 양식·자료" hint="공용 자료실의 양식 이름, 관련 공문 등을 적어 두세요.">
          <TextArea value={v.links} onChange={set("links")} rows={2} placeholder="공용 자료실: '과학의 날 운영 계획' 양식" />
        </Field>
        {warnings.length > 0 && (
          <ul className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {warnings.map((w) => (
              <li key={w}>⚠ {w}</li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

export default function Handover() {
  const { supabase, profile, isAdmin } = useAuth();
  const departments = useDepartments();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [dept, setDept] = useState("");
  const [timing, setTiming] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Partial<Note> | null | undefined>(undefined);
  const [viewing, setViewing] = useState<Note | null>(null);

  const load = useCallback(async () => {
    let query = supabase.from("handover_notes").select("*").order("department").order("updated_at", { ascending: false });
    if (dept) query = query.eq("department", dept);
    if (timing) query = query.eq("timing", timing);
    const w = cleanQuery(q);
    if (w) query = query.or(`title.ilike.*${w}*,body.ilike.*${w}*`);
    const { data } = await query.limit(300);
    setNotes((data as Note[]) ?? []);
  }, [supabase, dept, timing, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const remove = async (n: Note) => {
    if (!confirm(`'${n.title}' 기록을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    await supabase.from("handover_notes").delete().eq("id", n.id);
    load();
  };
  const canEdit = (n: Note) => isAdmin || n.owner_id === profile?.id;

  // 부서별로 묶기
  const groups = new Map<string, Note[]>();
  (notes ?? []).forEach((n) => groups.set(n.department || "부서 미지정", [...(groups.get(n.department || "부서 미지정") ?? []), n]));

  return (
    <div>
      <div className="mb-5 grid gap-2 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <input className={inputCls} placeholder="업무명, 내용으로 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputCls} value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">모든 부서</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>{d.name}</option>
          ))}
        </select>
        <select className={inputCls} value={timing} onChange={(e) => setTiming(e.target.value)}>
          <option value="">모든 시기</option>
          {TIMINGS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button type="button" onClick={() => setEditing(null)} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
          + 업무 기록
        </button>
      </div>

      {notes === null ? (
        <p className="text-sm text-gray-400">불러오는 중…</p>
      ) : notes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
          {q || dept || timing ? "조건에 맞는 기록이 없습니다." : "아직 기록이 없습니다. 내가 맡은 반복 업무를 처음으로 기록해 보세요."}
        </div>
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([name, list]) => (
            <section key={name}>
              <h2 className="mb-2 font-semibold text-gray-700">
                {name} <span className="text-sm font-normal text-gray-400">{list.length}건</span>
              </h2>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {list.map((n) => (
                  <li key={n.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    {n.timing && <span className="w-14 shrink-0 rounded bg-brand-50 px-1.5 py-0.5 text-center text-xs text-brand-700">{n.timing}</span>}
                    <button type="button" onClick={() => setViewing(n)} className="min-w-0 flex-1 text-left">
                      <div className="truncate font-medium hover:text-brand-600">{n.title}</div>
                      <div className="truncate text-xs text-gray-400">
                        {n.author_name || "작성자"} · {formatDateTime(n.updated_at)} · {n.body.split("\n")[0]}
                      </div>
                    </button>
                    {canEdit(n) && (
                      <span className="flex gap-1.5">
                        <SmallButton onClick={() => setEditing(n)}>수정</SmallButton>
                        <SmallButton variant="danger" onClick={() => remove(n)}>삭제</SmallButton>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {viewing && (
        <Modal title={viewing.title} onClose={() => setViewing(null)}>
          <div className="mb-3 text-xs text-gray-500">
            {viewing.department || "부서 미지정"} · {viewing.timing || "시기 미지정"} · {viewing.author_name || "작성자"} · {formatDateTime(viewing.updated_at)}
          </div>
          <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm leading-6">{viewing.body || "내용 없음"}</pre>
          {viewing.links && (
            <div className="mt-3 text-sm">
              <div className="mb-1 text-xs font-medium text-gray-500">관련 양식·자료</div>
              <pre className="whitespace-pre-wrap text-sm text-gray-700">{viewing.links}</pre>
            </div>
          )}
        </Modal>
      )}
      {editing !== undefined && (
        <NoteEditor
          note={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            load();
          }}
        />
      )}
    </div>
  );
}
