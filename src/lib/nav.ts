export type Tone = "coral" | "peach" | "butter" | "mint" | "sky" | "lavender" | "rose" | "sand";

export type NavItem = {
  label: string;
  href?: string;
  icon: string;
  tone: Tone;
  /** 홈 화면 카드 설명 */
  desc?: string;
};
export type NavSection = { title: string; items: NavItem[]; adminOnly?: boolean };

/** 파스텔 색 묶음. Tailwind가 찾을 수 있도록 클래스 이름을 통째로 적는다 */
export const TONE: Record<Tone, { tile: string; soft: string; text: string; ring: string; dot: string }> = {
  coral: { tile: "bg-brand-100", soft: "bg-brand-50", text: "text-brand-700", ring: "hover:border-brand-200", dot: "bg-brand-400" },
  peach: { tile: "bg-orange-100", soft: "bg-orange-50", text: "text-orange-700", ring: "hover:border-orange-200", dot: "bg-orange-300" },
  butter: { tile: "bg-amber-100", soft: "bg-amber-50", text: "text-amber-700", ring: "hover:border-amber-200", dot: "bg-amber-300" },
  mint: { tile: "bg-emerald-100", soft: "bg-emerald-50", text: "text-emerald-700", ring: "hover:border-emerald-200", dot: "bg-emerald-300" },
  sky: { tile: "bg-sky-100", soft: "bg-sky-50", text: "text-sky-700", ring: "hover:border-sky-200", dot: "bg-sky-300" },
  lavender: { tile: "bg-violet-100", soft: "bg-violet-50", text: "text-violet-700", ring: "hover:border-violet-200", dot: "bg-violet-300" },
  rose: { tile: "bg-rose-100", soft: "bg-rose-50", text: "text-rose-700", ring: "hover:border-rose-200", dot: "bg-rose-300" },
  sand: { tile: "bg-gray-100", soft: "bg-gray-50", text: "text-gray-700", ring: "hover:border-gray-300", dot: "bg-gray-300" },
};

// href가 없는 메뉴는 이후 단계에서 개발 예정 ("준비 중" 표시)
export const NAV: NavSection[] = [
  {
    title: "문서 작성",
    items: [
      { label: "메시지 작성", href: "/message", icon: "💬", tone: "sky", desc: "교직원·학생·학부모 안내와 협조 요청을 대상과 문체에 맞게" },
      { label: "내부결재 기안", href: "/draft", icon: "📝", tone: "coral", desc: "관련 근거·일시·예산·붙임까지 공문서 형식 그대로" },
      { label: "물품 구입 품의", href: "/purchase", icon: "🧾", tone: "butter", desc: "단가·수량만 넣으면 총액과 금액 한글 표기까지 자동" },
      { label: "운영계획서", href: "/plan", icon: "📋", tone: "mint", desc: "일정·업무 분장·예산 표를 갖춘 계획서" },
      { label: "결과보고서", href: "/report", icon: "📊", tone: "lavender", desc: "참여율·집행률을 계산해 주는 결과 보고" },
      { label: "가정통신문", href: "/letter", icon: "✉️", tone: "rose", desc: "안내·신청서·설문을 절취선 회신서까지" },
      { label: "협의회 문서", href: "/meeting", icon: "🤝", tone: "peach", desc: "개최 안내·회의록·협의 결과·업무 분장" },
      { label: "문서 일괄 생성", href: "/batch", icon: "⚡", tone: "butter", desc: "한 번 입력으로 기안·계획서·메시지·통신문을 한꺼번에" },
      { label: "문서 다듬기 (AI)", href: "/polish", icon: "✨", tone: "lavender", desc: "맞춤법·공문체·요약·결재 전 검토를 AI로" },
    ],
  },
  {
    title: "문서 관리 및 공유",
    items: [
      { label: "공용 자료실", href: "/library", icon: "📚", tone: "mint", desc: "선생님들이 함께 만든 검증된 양식" },
      { label: "나의 문서함", href: "/my", icon: "🗂", tone: "sky", desc: "내가 저장한 문서와 등록한 양식" },
      { label: "즐겨찾기", href: "/favorites", icon: "⭐", tone: "butter", desc: "자주 쓰는 양식 모아 보기" },
      { label: "양식 등록", href: "/templates/new", icon: "➕", tone: "coral", desc: "내 양식을 만들어 공유하기" },
      { label: "업무 인수인계", href: "/handover", icon: "🔁", tone: "peach", desc: "해마다 반복되는 업무 기록" },
      { label: "최근 사용 양식", icon: "🕘", tone: "sand" },
    ],
  },
  {
    title: "시스템 관리",
    adminOnly: true,
    items: [
      { label: "양식 승인·관리", href: "/admin/templates", icon: "✅", tone: "mint" },
      { label: "사용자 관리", href: "/admin/users", icon: "👥", tone: "sky" },
      { label: "학교·부서 설정", href: "/admin/settings", icon: "⚙️", tone: "sand" },
    ],
  },
];

const EXTRA: NavItem[] = [
  { label: "내 설정", href: "/settings", icon: "🙋", tone: "peach" },
  { label: "양식 수정", href: "/templates/", icon: "✏️", tone: "coral" },
];

/** 현재 주소에 해당하는 메뉴 (페이지 머리말 색 맞추기용) */
export function navItemFor(pathname: string): NavItem | undefined {
  const all = [...NAV.flatMap((s) => s.items), ...EXTRA];
  return all.find((i) => i.href === pathname) ?? all.find((i) => i.href && i.href !== "/" && pathname.startsWith(i.href));
}

export function findNav(href: string): NavItem {
  const item = NAV.flatMap((s) => s.items).find((i) => i.href === href);
  if (!item) throw new Error(`메뉴에 없는 주소: ${href}`);
  return item;
}
