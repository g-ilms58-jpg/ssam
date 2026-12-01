"use client";

import { usePathname } from "next/navigation";
import { weekdayOf } from "@/lib/korean";
import { TONE, navItemFor } from "@/lib/nav";

export const inputCls =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:border-brand-300 focus:ring-4 focus:ring-brand-100/70";

/** 제목 앞의 이모지를 떼어 낸다 ("💬 메시지 작성" → ["💬", "메시지 작성"]) */
function splitIcon(title: string): [string | null, string] {
  const m = title.match(/^(\S+)\s+(.+)$/);
  if (m && !/[\p{L}\p{N}]/u.test(m[1])) return [m[1], m[2]];
  return [null, title];
}

export function PageHeader({ title, desc }: { title: string; desc: string }) {
  const pathname = usePathname();
  const nav = navItemFor(pathname);
  const tone = TONE[nav?.tone ?? "coral"];
  const [icon, text] = splitIcon(title);
  return (
    <div className="mb-8 flex items-start gap-4">
      {icon && (
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-[28px] ${tone.tile}`} aria-hidden>
          {icon}
        </div>
      )}
      <div className="min-w-0 pt-0.5">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{text}</h1>
        <p className="mt-1 text-sm leading-6 text-gray-500">{desc}</p>
      </div>
    </div>
  );
}

export function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200/70 bg-white p-5 shadow-soft sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-gray-800">
          <span className="h-4 w-1 rounded-full bg-brand-300" aria-hidden />
          {title}
        </h2>
        {action}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-400">{hint}</span>}
    </label>
  );
}

export function Text({
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputMode?: "numeric" | "text";
}) {
  return (
    <input
      className={inputCls}
      value={value}
      placeholder={placeholder}
      inputMode={inputMode}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      className={inputCls}
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
            value === o
              ? "border-brand-300 bg-brand-100 font-semibold text-brand-700"
              : "border-gray-200 bg-white text-gray-600 hover:border-brand-200 hover:bg-brand-50"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/** 날짜 입력 + 요일 자동 표시 */
export function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const day = weekdayOf(value);
  return (
    <div className="flex items-center gap-2">
      <input type="date" className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
      <span
        className={`w-10 shrink-0 text-center text-sm font-semibold ${
          day === "토" ? "text-sky-600" : day === "일" ? "text-rose-500" : "text-gray-600"
        }`}
      >
        {day ? `(${day})` : ""}
      </span>
    </div>
  );
}

export function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <input type="time" className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-brand-500"
      />
      {label}
    </label>
  );
}

export function SmallButton({
  children,
  onClick,
  variant = "default",
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant?: "default" | "danger" | "primary";
}) {
  const cls =
    variant === "primary"
      ? "bg-brand-500 text-white hover:bg-brand-600 border-brand-500"
      : variant === "danger"
        ? "border-gray-200 bg-white text-gray-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50"
        : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-300";
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-3.5 py-1.5 text-sm transition ${cls}`}>
      {children}
    </button>
  );
}
