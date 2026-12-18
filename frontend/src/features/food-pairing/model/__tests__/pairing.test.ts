import { describe, expect, it } from "vitest";
import type { CatalogCardItem } from "../../../catalog/model/catalog";
import { FOODS, resolveFood } from "../foods";
import { DEFAULT_OPTIONS, parsePairingOptions, pairingQuery, recommendPairings } from "../pairing";

const now = Date.parse("2026-12-17T12:00:00Z");
const item = (overrides: Partial<CatalogCardItem> = {}): CatalogCardItem => ({
  id: 1, name: "테스트 몰트", brand: "테스트", product_code: "TEST", category: "WHISKY", sub_category: "Single Malt", country: "Scotland", alcohol_percent: 40, volume: 700, image_url: "", view_count: 0,
  sweet: 2, smoky: 0.5, fruity: 3, body: 1.5, spicy: null, woody: null, lowest_price: 45000,
  vendors: [{ source: "EMART", current_price: 45000, original_price: 0, product_url: "", discount_percent: 0, crawled_at: "2026-12-16T12:00:00Z" }], ...overrides,
});
const options = { ...DEFAULT_OPTIONS, food: "sashimi" };
describe("음식 추천 계약", () => {
  it("30개 고유 음식과 동의어를 정규화한다", () => {
    expect(FOODS).toHaveLength(30);
    expect(new Set(FOODS.map(f => f.id)).size).toBe(30);
    expect(resolveFood(" 사 시 미 ")?.id).toBe("sashimi");
    expect(resolveFood("ＢＢＱ")?.id).toBe("barbecue");
    expect(resolveFood("고기")?.id).toBe("meat");
  });
  it("향미가 비슷한 실상품만 반환하고 vendors를 유지한다", () => {
    const source = item(); const result = recommendPairings([source, item({ id: 2, smoky: 5, body: 5, fruity: 0 })], options, now);
    expect(result.items.map(r => r.liquor.id)).toEqual([1]);
    expect(result.items[0].liquor.vendors).toBe(source.vendors);
    expect(result.items[0].basis).toBe("style");
  });
  it("비위스키·미확인 종류는 제외한다", () => {
    expect(recommendPairings([item({ category: "wine", sub_category: "" }), item({ id: 2, category: "Unknown", sub_category: "" })], options, now).items).toHaveLength(0);
  });
  it("담백한 회에는 강한 훈연을 다른 축으로 상쇄하지 않는다", () => {
    expect(recommendPairings([item({ smoky: 4 })], options, now).items).toHaveLength(0);
  });
  it("필수 축 결측과 3개 미만 축은 제외하고 null을 0으로 채우지 않는다", () => {
    expect(recommendPairings([item({ smoky: null }), item({ id: 2, sweet: null, fruity: null })], options, now).items).toHaveLength(0);
    expect(recommendPairings([item({ sweet: null })], options, now).items).toHaveLength(1);
  });
  it.each([60, -1, Number.NaN, Infinity])("척도가 잘못된 값 %s는 자동 보정하지 않는다", value => {
    expect(recommendPairings([item({ sweet: value })], options, now).items).toHaveLength(0);
  });
  it("피트 제외를 지키고 예산을 묵시적으로 완화하지 않는다", () => {
    expect(recommendPairings([item({ smoky: 2 })], { ...options, peat: "no" }, now).items).toHaveLength(0);
    expect(recommendPairings([item({ vendors: [ { ...item().vendors[0], current_price: 50001 } ] })], { ...options, budget: "50000" }, now).items).toHaveLength(0);
  });
  it.each(["", "invalid", "2026-10-01", "2027-01-01"])("미확인/오래된/미래 가격 %s는 예산 후보가 아니다", date => {
    const source = item({ vendors: [{ ...item().vendors[0], crawled_at: date }] });
    expect(recommendPairings([source], { ...options, budget: "50000" }, now).items).toHaveLength(0);
    expect(recommendPairings([source], options, now).items[0].price_unverified).toBe(true);
  });
  it("새 가격이 예산 초과면 오래된 싼 가격으로 통과시키지 않는다", () => {
    const vendors = [{ ...item().vendors[0], current_price: 1000, crawled_at: "2025-01-01" }, { ...item().vendors[0], current_price: 60000 }];
    expect(recommendPairings([item({ vendors })], { ...options, budget: "50000" }, now).items).toHaveLength(0);
  });
  it("조리법에 따라 순위가 달라지고 이유를 제공한다", () => {
    const items = [item({ id: 1, sweet: 1 }), item({ id: 2, sweet: 4 })];
    expect(recommendPairings(items, options, now).items[0].liquor.id).toBe(1);
    const sweet = recommendPairings(items, { ...options, sauce: "sweet" }, now);
    expect(sweet.items[0].liquor.id).toBe(2);
    expect(sweet.items[0].reasons.join(" ")).toContain("달콤한 양념");
  });
  it("중복 제거, 동률 id 정렬, 최대 20개", () => {
    const items = Array.from({ length: 25 }, (_, i) => item({ id: 25 - i }));
    const result = recommendPairings([...items, items[0]], options, now);
    expect(result.total).toBe(25); expect(result.items).toHaveLength(20); expect(result.items[0].liquor.id).toBe(1);
  });
  it("미등록 음식은 임의 확정하지 않고 후보를 반환한다", () => {
    const result = recommendPairings([item()], { ...DEFAULT_OPTIONS, q: "치" }, now);
    expect(result.food).toBeNull(); expect(result.items).toHaveLength(0); expect(result.suggestions.length).toBeGreaterThan(0);
  });
  it("입력 검증과 URL 왕복", () => {
    expect(parsePairingOptions(new URLSearchParams("q=" + "가".repeat(81)))).toBeNull();
    expect(parsePairingOptions(new URLSearchParams("food=missing"))).toBeNull();
    expect(parsePairingOptions(new URLSearchParams("budget=-1"))).toBeNull();
    expect(parsePairingOptions(new URLSearchParams("peat=maybe"))).toBeNull();
    expect(parsePairingOptions(new URLSearchParams(pairingQuery({ ...options, sauce: "sweet" })))).toEqual({ ...options, sauce: "sweet" });
  });
});
