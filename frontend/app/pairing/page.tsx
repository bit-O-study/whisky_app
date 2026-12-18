import { Suspense } from "react";
import type { Metadata } from "next";
import FoodPairingPage from "../../src/features/food-pairing/ui/FoodPairingPage";

export const metadata: Metadata = {
  title: "음식으로 위스키 찾기 | 위스키다모아",
  description: "회, 삼겹살, 치킨 등 음식과 어울리는 위스키 스타일을 찾고 판매처 가격을 비교하세요.",
  alternates: { canonical: "/pairing" },
  robots: { index: false, follow: true },
};
export default function PairingPage() {
  return <Suspense fallback={<p role="status" className="pairing-status">음식 검색 화면을 준비하고 있어요…</p>}><FoodPairingPage /></Suspense>;
}
