"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 작성 중인 내용을 이 브라우저에 임시 저장한다 (새로고침해도 유지).
 * 저장 실패(사생활 보호 모드 등)는 조용히 무시한다.
 */
export function useLocalState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장된 값은 마운트 후에만 읽을 수 있음
      if (raw) setValue({ ...initial, ...JSON.parse(raw) });
    } catch {}
    loaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  const reset = () => {
    setValue(initial);
    try {
      localStorage.removeItem(key);
    } catch {}
  };

  return [value, setValue, reset] as const;
}
