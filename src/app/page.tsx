import Link from "next/link";

const READY = [
  {
    href: "/batch",
    emoji: "⚡",
    title: "문서 일괄 생성",
    desc: "업무 정보를 한 번만 입력하면 기안문·계획서·메시지·가정통신문을 한꺼번에 만듭니다.",
  },
  {
    href: "/plan",
    emoji: "📋",
    title: "운영계획서 · 결과보고서",
    desc: "필요한 항목만 골라 일정·업무 분장·예산 표까지 갖춘 계획서와 결과보고서를 만듭니다.",
  },
  {
    href: "/letter",
    emoji: "✉️",
    title: "가정통신문",
    desc: "행사 안내, 참가 신청서, 설문조사를 절취선 회신서까지 포함해 만듭니다.",
  },
  {
    href: "/message",
    emoji: "💬",
    title: "메시지 작성",
    desc: "교직원·학생·학부모 안내, 협조 요청, 감사 메시지를 대상과 문체에 맞게 작성합니다.",
  },
  {
    href: "/draft",
    emoji: "📝",
    title: "내부결재 기안",
    desc: "관련 근거, 일시·요일, 소요 예산, 붙임까지 공문서 형식에 맞춰 기안문을 만듭니다.",
  },
  {
    href: "/purchase",
    emoji: "🧾",
    title: "물품 구입 품의",
    desc: "단가와 수량만 넣으면 소계·총액·산출 근거와 금액 한글 표기가 자동으로 완성됩니다.",
  },
];

const AUTO = ["날짜 입력 시 요일 자동 표시", "금액 한글 변환 (금150,000원(금일십오만원))", "항목 번호 자동 정렬 (1. → 가. → 1) → 가))", "붙임·끝. 자동 작성", "누락 항목 확인", "작성 중 내용 자동 임시 저장"];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <section className="mb-10 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white">
        <p className="text-sm opacity-80">선생님의 스마트 업무 파트너</p>
        <h1 className="mt-1 text-3xl font-bold">쌤비서 SSAM</h1>
        <p className="mt-3 text-lg">선생님의 업무는 가볍게, 수업은 풍성하게!</p>
      </section>

      <h2 className="mb-3 text-lg font-semibold">바로 시작하기</h2>
      <div className="mb-10 grid gap-4 sm:grid-cols-3">
        {READY.map((r) => (
          <Link
            key={r.href}
            href={r.href}
            className="group rounded-xl border border-gray-200 bg-white p-5 transition hover:border-brand-500 hover:shadow-md"
          >
            <div className="text-3xl">{r.emoji}</div>
            <div className="mt-3 font-semibold group-hover:text-brand-600">{r.title} →</div>
            <p className="mt-1 text-sm text-gray-500">{r.desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">자동으로 처리해요</h2>
          <ul className="space-y-1.5 text-sm text-gray-600">
            {AUTO.map((a) => (
              <li key={a}>✓ {a}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">안전하게 사용해요</h2>
          <ul className="space-y-1.5 text-sm text-gray-600">
            <li>• 학생 개인정보·민감 정보는 입력하지 마세요.</li>
            <li>• 작성 중인 내용은 이 브라우저에 임시 저장되고, &apos;문서함에 저장&apos;한 문서는 본인만 볼 수 있습니다.</li>
            <li>• 문서번호·예산은 입력한 값만 사용하고 임의로 만들지 않습니다.</li>
            <li>• 생성 문서는 사용 전에 반드시 직접 확인해 주세요.</li>
            <li>• 실제 결재나 메시지 발송은 하지 않습니다.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
