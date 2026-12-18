import { describe, expect, it } from "vitest";
import type { CatalogCardItem } from "../catalog";
import { ageYears, searchCatalog, searchSuggestions } from "../catalog-search";
import { activeFilterChips, EMPTY_FILTERS, filterCatalog } from "../catalog-filters";

const item = (id: number, name: string, price = 100000, original = 0): CatalogCardItem => ({
  id, product_code: "", name, brand: "", category: "", sub_category: "", country: "", alcohol_percent: 0, volume: 700, image_url: "",
  vendors: [{ source: "EMART", current_price: price, original_price: original, product_url: "", discount_percent: 0, crawled_at: new Date().toISOString() }],
  lowest_price: price, view_count: 0, sweet: null, smoky: null, fruity: null, spicy: null, woody: null, body: null,
});
const items = [
  item(1, "맥캘란 12년 셰리 오크 700ml", 119000),
  item(2, "글렌피딕 12년 700ml", 79000, 89000),
  item(3, "조니워커 블랙 12년 700ml", 49000),
  item(4, "멕네어스럼릭 12년 700ml", 99000),
  item(5, "맥네어스럼릭 10CS 배치 3 700ml", 129000),
  item(6, "글렌알라키 2014 신테이스 파트 3 700ml", 159000),
  item(7, "와일드터키 101 750ml", 25000),
];
const ids = (query: string) => searchCatalog(items, query).map(entry => entry.id);

describe("catalog search", () => {
  it("finds brands by other spellings and English names", () => {
    expect(ids("맥켈란")).toEqual([1]);
    expect(ids("macallan")).toEqual([1]);
    expect(ids("Glenfiddich 12")).toEqual([2]);
    expect(ids("죠니워커")).toEqual([3]);
    expect(ids("멕네어스럼릭").sort()).toEqual([4, 5]);
  });
  it("ignores spacing and word order", () => {
    expect(ids("조니 워커")).toEqual([3]);
    expect(ids("12년 글렌피딕")).toEqual([2]);
    expect(ids("와일드 터키")).toEqual([7]);
  });
  it("suggests brands with their English name and products", () => {
    const result = searchSuggestions(items, "macal");
    expect(result.brands[0]).toMatchObject({ label: "맥캘란", english: "macallan", count: 1 });
    expect(result.products.map(entry => entry.id)).toEqual([1]);
  });
  it("reads age statements but not vintages", () => {
    expect(ageYears("글렌피딕 12년 700ml")).toBe(12);
    expect(ageYears("글렌알라키 2014 신테이스")).toBeNull();
    expect(ageYears("로크로몬드 47년 700ml")).toBe(47);
  });
});

describe("price, age and discount filters", () => {
  it("narrows by price band, age band and discount", () => {
    expect(filterCatalog(items, { ...EMPTY_FILTERS, price: "under3" }).map(entry => entry.id)).toEqual([7]);
    expect(filterCatalog(items, { ...EMPTY_FILTERS, price: "10to20" }).map(entry => entry.id)).toEqual([1, 5, 6]);
    expect(filterCatalog(items, { ...EMPTY_FILTERS, age: "nas" }).map(entry => entry.id)).toEqual([5, 6, 7]);
    expect(filterCatalog(items, { ...EMPTY_FILTERS, discount: true }).map(entry => entry.id)).toEqual([2]);
  });
  it("labels active filters as removable chips", () => {
    expect(activeFilterChips({ ...EMPTY_FILTERS, price: "5to10", age: "le12", discount: true }).map(chip => chip.label)).toEqual(["5~10만 원", "12년 이하", "할인 중"]);
  });
});
