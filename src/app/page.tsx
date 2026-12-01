const menus = [
  {
    title: "문서 작성",
    items: ["메시지 작성", "내부결재 기안", "물품 구입 품의", "운영계획서", "결과보고서", "가정통신문", "협의회 문서", "문서 다듬기", "문서 일괄 생성"],
  },
  {
    title: "문서 관리 및 공유",
    items: ["공용 자료실", "나의 문서함", "즐겨찾기", "양식 등록", "문서 검색", "최근 사용 양식"],
  },
  {
    title: "시스템 관리",
    items: ["사용자 관리", "양식 관리", "환경 설정"],
  },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-bold">쌤비서 SSAM</h1>
        <p className="mt-2 text-gray-500">선생님의 업무는 가볍게, 수업은 풍성하게!</p>
      </header>
      <div className="grid gap-6 sm:grid-cols-3">
        {menus.map((m) => (
          <section key={m.title} className="rounded-xl border border-gray-200 p-5">
            <h2 className="mb-3 font-semibold">{m.title}</h2>
            <ul className="space-y-1 text-sm text-gray-600">
              {m.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-10 text-xs text-gray-400">개발 환경 구축 완료 · 기능은 단계별로 추가됩니다.</p>
    </main>
  );
}
