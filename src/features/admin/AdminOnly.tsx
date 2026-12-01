"use client";

import { useAuth } from "@/components/AuthProvider";

export default function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <p className="rounded-lg bg-gray-100 p-6 text-sm text-gray-500">관리자만 사용할 수 있는 메뉴입니다.</p>;
  return <>{children}</>;
}
