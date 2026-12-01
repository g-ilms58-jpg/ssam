"use client";

import { Card, DateInput, Field, SmallButton, TimeInput, inputCls } from "./ui";

/** 문서에 넣을 항목 고르기 (여러 개 선택) */
export function SectionPicker<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T[];
  onChange: (v: T[]) => void;
}) {
  const toggle = (o: T) => onChange(value.includes(o) ? value.filter((x) => x !== o) : options.filter((x) => x === o || value.includes(x)));
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => toggle(o)}
          className={`rounded-full border px-3 py-1 text-sm ${
            value.includes(o) ? "border-brand-500 bg-brand-50 text-brand-700" : "border-gray-300 bg-white text-gray-400 line-through"
          }`}
        >
          {value.includes(o) ? "✓ " : ""}
          {o}
        </button>
      ))}
    </div>
  );
}

export type Column<R> = { key: keyof R & string; label: string; placeholder?: string; width?: string; numeric?: boolean; multiline?: boolean };

/** 표 형태 입력 (행 추가·삭제) */
export function RowsEditor<R extends Record<string, string>>({
  title,
  columns,
  rows,
  onChange,
  empty,
  hint,
}: {
  title: string;
  columns: Column<R>[];
  rows: R[];
  onChange: (rows: R[]) => void;
  empty: R;
  hint?: string;
}) {
  const update = (i: number, key: keyof R, value: string) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  const template = columns.map((c) => c.width ?? "1fr").join(" ") + " auto";
  return (
    <Card title={title} action={<SmallButton onClick={() => onChange([...rows, { ...empty }])}>+ 행 추가</SmallButton>}>
      {hint && <p className="-mt-2 text-xs text-gray-400">{hint}</p>}
      <div className="space-y-2">
        <div className="hidden gap-2 text-xs text-gray-500 sm:grid" style={{ gridTemplateColumns: template }}>
          {columns.map((c) => (
            <span key={c.key}>{c.label}</span>
          ))}
          <span className="w-12" />
        </div>
        {rows.map((r, i) => (
          <div key={i} className="grid gap-2 rounded-lg bg-gray-50 p-2 sm:bg-transparent sm:p-0" style={{ gridTemplateColumns: template }}>
            {columns.map((c) =>
              c.multiline ? (
                <textarea
                  key={c.key}
                  className={inputCls}
                  rows={Math.max(1, (r[c.key] ?? "").split("\n").length)}
                  placeholder={c.placeholder ?? c.label}
                  value={r[c.key] ?? ""}
                  onChange={(e) => update(i, c.key, e.target.value)}
                />
              ) : (
                <input
                  key={c.key}
                  className={`${inputCls} ${c.numeric ? "text-right" : ""}`}
                  inputMode={c.numeric ? "numeric" : undefined}
                  placeholder={c.placeholder ?? c.label}
                  value={r[c.key] ?? ""}
                  onChange={(e) => update(i, c.key, c.numeric ? e.target.value.replace(/[^\d]/g, "") : e.target.value)}
                />
              ),
            )}
            <SmallButton variant="danger" onClick={() => onChange(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : [{ ...empty }])}>
              삭제
            </SmallButton>
          </div>
        ))}
      </div>
    </Card>
  );
}

type When = { date: string; endDate?: string; startTime: string; endTime: string };

/** 공통 일시 입력 (시작일·종료일·시간, 요일 자동 표시) */
export function WhenFields<T extends When>({
  value,
  onChange,
  withEnd = true,
}: {
  value: T;
  onChange: (patch: Partial<When>) => void;
  withEnd?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={withEnd ? "시작일" : "날짜"}>
        <DateInput value={value.date} onChange={(v) => onChange({ date: v })} />
      </Field>
      {withEnd && (
        <Field label="종료일 (기간일 때)">
          <DateInput value={value.endDate ?? ""} onChange={(v) => onChange({ endDate: v })} />
        </Field>
      )}
      <Field label="시작 시간">
        <TimeInput value={value.startTime} onChange={(v) => onChange({ startTime: v })} />
      </Field>
      <Field label="종료 시간">
        <TimeInput value={value.endTime} onChange={(v) => onChange({ endTime: v })} />
      </Field>
    </div>
  );
}
