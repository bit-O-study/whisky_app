"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import CatalogNavigation from "../../catalog/ui/CatalogNavigation";
import LiquorCard from "../../catalog/ui/LiquorCard";
import { PromoBanner } from "../../catalog/ui/PromoBanner";
import { FOOD_GROUPS, FOODS, resolveFood } from "../model/foods";
import { DEFAULT_OPTIONS, pairingQuery, parsePairingOptions, type PairingOptions } from "../model/pairing";
import { usePairings } from "../api/use-pairings";

export default function FoodPairingPage() {
  const router = useRouter();
  const params = useSearchParams();
  const parsed = parsePairingOptions(new URLSearchParams(params.toString()));
  const options = parsed ?? DEFAULT_OPTIONS;
  const query = pairingQuery(options);
  const selected = options.food ? FOODS.find(f => f.id === options.food) : resolveFood(options.q);
  const hasSearch = Boolean(options.food || options.q);
  const { result, loading, error, retry } = usePairings(query, Boolean(parsed) && hasSearch);
  function update(patch: Partial<PairingOptions>) {
    const next = pairingQuery({ ...options, ...patch });
    router.push("/pairing" + (next ? "?" + next : ""), { scroll: false });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    update({ q, food: "" });
  }
  const resetFilters = () => update({ sauce: "plain", peat: "all", budget: "all" });
  return <main className="catalog-shell compare-shell pairing-page">
    <header className="compare-header"><div className="compare-container header-inner">
      <Link href="/" className="compare-brand" aria-label="위스키다모아"><Image src="/branding/app-icon-v3.png" alt="" width={40} height={40} className="rounded-xl" priority />위스키다모아</Link>
      <form className="compare-search" onSubmit={submit}><label className="sr-only" htmlFor="food-search">음식 검색</label><span aria-hidden="true">⌕</span><input key={query} id="food-search" name="q" type="search" placeholder="회, 삼겹살 등 음식 검색" maxLength={80} defaultValue={options.q || selected?.name || ""} /><button className="pairing-search-submit" type="submit">검색</button></form>
    </div><CatalogNavigation current="pairing" /></header>
    <div className="compare-container"><PromoBanner />
      {!parsed ? <section className="pairing-empty"><h1>검색 조건을 확인해주세요</h1><p>올바르지 않은 음식이나 필터가 포함되어 있어요.</p><Link href="/pairing" className="pairing-primary">다시 시작하기</Link></section> : <>
        <section className="pairing-heading"><p className="pairing-eyebrow">음식으로 찾기 · 베타</p><div><h1>{selected ? `${selected.name}와 어울리는 위스키` : hasSearch ? "음식 검색 결과" : "오늘, 어떤 음식과 함께하나요?"}</h1>{hasSearch && <Link href="/pairing" className="pairing-text-link">음식 바꾸기</Link>}</div><p>{selected?.note ?? "음식 이름이나 종류로 위스키를 찾아보고, 판매처 가격까지 비교하세요."}</p></section>
        {!hasSearch && <><section className="pairing-categories" aria-label="음식 종류">{FOOD_GROUPS.map(group => <button key={group.id} onClick={() => update({ food: group.food_id, q: "" })}><strong>{group.name}</strong><span>{FOODS.filter(f => f.group === group.id).slice(0, 3).map(f => f.name).join(" · ")}</span></button>)}</section><div className="pairing-chips"><span>자주 찾는 음식</span>{["sashimi", "salmon", "pork", "steak", "galbi"].map(id => <button key={id} onClick={() => update({ food: id, q: "" })}>{FOODS.find(f => f.id === id)?.name}</button>)}</div><p className="pairing-beta">등록된 위스키의 향미 정보를 음식별 기준과 비교합니다. 전문가의 시식 검증을 마친 추천은 아니며 개인 취향에 따라 달라질 수 있어요.</p></>}
        {selected && <><div className="pairing-chips" aria-label="음식 세부 종류">{FOODS.filter(f => f.group === selected.group).map(f => <button key={f.id} aria-pressed={f.id === selected.id} onClick={() => update({ food: f.id, q: "" })}>{f.name}</button>)}</div><div className="pairing-layout"><aside className="pairing-filters" aria-label="페어링 조건"><div><h2>페어링 조건</h2><button onClick={resetFilters}>초기화</button></div>
          <label>조리·소스<select value={options.sauce} onChange={e => update({ sauce: e.target.value as PairingOptions["sauce"] })}><option value="plain">음식 기본 조건</option><option value="sweet">달콤한 양념</option><option value="hot">매운 양념</option></select></label>
          <label>피트 취향<select value={options.peat} onChange={e => update({ peat: e.target.value as PairingOptions["peat"] })}><option value="all">피트 상관없음</option><option value="no">피트 제외</option></select></label>
          <label>예산<select value={options.budget} onChange={e => update({ budget: e.target.value as PairingOptions["budget"] })}><option value="all">예산 전체</option><option value="50000">5만원 이하</option><option value="80000">8만원 이하</option><option value="100000">10만원 이하</option></select></label><p>예산은 최근 30일 안에 확인된 가격만 적용해요. 재고와 최종 가격은 판매처에서 확인해주세요.</p></aside>
          <section className="pairing-results" aria-label="음식 추천 결과" aria-busy={loading}><p className="pairing-context">{selected.name} · {options.sauce === "plain" ? "음식 기본 조건" : options.sauce === "sweet" ? "달콤한 양념" : "매운 양념"}{options.peat === "no" && " · 피트 제외"}{options.budget !== "all" && ` · ${Number(options.budget).toLocaleString("ko-KR")}원 이하`}</p>
            <div role="status" aria-live="polite">{loading ? <p className="pairing-status">어울리는 스타일을 찾고 있어요…</p> : error ? <div className="pairing-empty"><h2>{error}</h2><button className="pairing-primary" onClick={retry}>다시 시도</button></div> : result && <p className="pairing-status">조건에 맞는 추천 {result.total}개{result.total > 20 && " · 상위 20개 표시"}</p>}</div>
            {!loading && !error && result && (result.items.length ? result.items.map(({ liquor, reasons, price_unverified }, index) => <div className="pairing-item" key={liquor.id}><LiquorCard liquor={liquor} prioritizeImage={index === 0} /><div className="pairing-reasons"><strong>스타일 기반 · 베타</strong>{reasons.map(reason => <p key={reason}>{reason}</p>)}{price_unverified && <p>최근 가격이 확인되지 않았어요. 판매처 가격을 재확인해주세요.</p>}</div></div>) : <div className="pairing-empty"><h2>추천할 수 있는 상품이 없어요</h2><p>조건에 맞는 위스키가 없거나 향미 정보가 부족할 수 있어요.</p><button className="pairing-primary" onClick={resetFilters}>조건 초기화</button></div>)}
            <p className="pairing-beta">향미 기준에 따른 탐색 제안입니다. 실제 시식이나 전문가 검수 결과를 뜻하지 않습니다.</p>
          </section></div></>}
        {hasSearch && !selected && <section className="pairing-empty" aria-live="polite">{loading ? <p>음식 이름을 찾고 있어요…</p> : error ? <><p>{error}</p><button onClick={retry} className="pairing-primary">다시 시도</button></> : <><h2>정확히 일치하는 음식을 찾지 못했어요</h2><p>다음 후보를 고르거나 음식 종류에서 찾아보세요.</p><div className="pairing-chips">{result?.suggestions.map(f => <button key={f.id} onClick={() => update({ food: f.id, q: "" })}>{f.name}</button>)}</div><Link href="/pairing" className="pairing-primary">음식 종류 보기</Link></>}</section>}
      </>}
      <footer className="compare-footer"><strong>위스키다모아</strong><p>음식에서 시작해 판매처 가격까지 비교하세요.</p><span>음식 추천 베타 · 정보 제공 목적</span></footer>
    </div>
  </main>;
}
