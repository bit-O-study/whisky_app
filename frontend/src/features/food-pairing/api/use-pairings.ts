"use client";

import { useEffect, useState } from "react";
import type { PairingResult } from "../model/pairing";

type ResponseState = { key: string; result: PairingResult | null; error: string | null };
export function usePairings(query: string, enabled: boolean) {
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<ResponseState | null>(null);
  const key = query + ":" + retry;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/food-pairings?" + query, { signal: controller.signal });
        if (!res.ok) throw new Error("Pairing request failed");
        const result: PairingResult = await res.json();
        if (active) setResponse({ key, result, error: null });
      } catch {
        if (active) setResponse({ key, result: null, error: "추천을 불러오지 못했어요. 잠시 후 다시 시도해주세요." });
      }
    }
    void load();
    return () => { active = false; controller.abort(); };
  }, [query, enabled, key]);
  return {
    loading: enabled && response?.key !== key,
    result: enabled && response?.key === key ? response.result : null,
    error: enabled && response?.key === key ? response.error : null,
    retry: () => setRetry(value => value + 1),
  };
}
