import Link from "next/link";

export default function CatalogNavigation({ current }: { current: "catalog" | "pairing" }) {
  return <nav className="compare-container catalog-navigation" aria-label="탐색 모드">
    <Link href="/" aria-current={current === "catalog" ? "page" : undefined}>가격 비교</Link>
    <Link href="/pairing" aria-current={current === "pairing" ? "page" : undefined}>음식으로 찾기 <span>베타</span></Link>
  </nav>;
}
