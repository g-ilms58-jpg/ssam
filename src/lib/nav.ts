export type NavItem = { label: string; href?: string };
export type NavSection = { title: string; items: NavItem[]; adminOnly?: boolean };

// href가 없는 메뉴는 이후 단계에서 개발 예정 ("준비 중" 표시)
export const NAV: NavSection[] = [
  {
    title: "문서 작성",
    items: [
      { label: "메시지 작성", href: "/message" },
      { label: "내부결재 기안", href: "/draft" },
      { label: "물품 구입 품의", href: "/purchase" },
      { label: "운영계획서" },
      { label: "결과보고서" },
      { label: "가정통신문" },
      { label: "협의회 문서" },
      { label: "문서 다듬기" },
      { label: "문서 일괄 생성" },
    ],
  },
  {
    title: "문서 관리 및 공유",
    items: [
      { label: "공용 자료실", href: "/library" },
      { label: "나의 문서함", href: "/my" },
      { label: "즐겨찾기", href: "/favorites" },
      { label: "양식 등록", href: "/templates/new" },
      { label: "최근 사용 양식" },
    ],
  },
  {
    title: "시스템 관리",
    adminOnly: true,
    items: [
      { label: "양식 승인·관리", href: "/admin/templates" },
      { label: "사용자 관리", href: "/admin/users" },
      { label: "학교·부서 설정", href: "/admin/settings" },
    ],
  },
];
