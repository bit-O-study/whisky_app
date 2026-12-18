import { FLAVOR_AXES, type CatalogCardItem, type FlavorAxis } from "../../catalog/model/catalog";
import { STALE_PRICE_DAYS } from "../../catalog/model/price-freshness";
import { FOODS, RULE_VERSION, resolveFood, suggestFoods, type Food } from "./foods";

export interface PairingOptions { q: string; food: string; sauce: "plain" | "sweet" | "hot"; peat: "all" | "no"; budget: "all" | "50000" | "80000" | "100000" }
export const DEFAULT_OPTIONS: PairingOptions = { q: "", food: "", sauce: "plain", peat: "all", budget: "all" };
export interface PairingItem { liquor: CatalogCardItem; reasons: string[]; basis: "style"; price_unverified: boolean }
export interface PairingResult { food: Food | null; suggestions: Food[]; items: PairingItem[]; total: number; rule_version: string }
export function parsePairingOptions(params: URLSearchParams): PairingOptions | null {
  const q = params.get("q")?.trim() ?? "";
  const food = params.get("food") ?? "";
  const sauce = params.get("sauce") ?? "plain";
  const peat = params.get("peat") ?? "all";
  const budget = params.get("budget") ?? "all";
  if (q.length > 80 || (food && !FOODS.some(item => item.id === food)) || !["plain", "sweet", "hot"].includes(sauce) || !["all", "no"].includes(peat) || !["all", "50000", "80000", "100000"].includes(budget)) return null;
  return { q, food, sauce, peat, budget } as PairingOptions;
}
export function pairingQuery(options: PairingOptions) {
  const params = new URLSearchParams();
  for (const key of Object.keys(options) as (keyof PairingOptions)[]) if (options[key] !== DEFAULT_OPTIONS[key]) params.set(key, options[key]);
  return params.toString();
}
const whiskyCategories = new Set(["whisky", "whiskey", "singlemalt", "blended", "blendedmalt", "singlegrain", "bourbon", "rye", "위스키", "싱글몰트", "블렌디드", "블렌디드몰트", "싱글그레인", "버번", "라이위스키"]);
export function isWhisky(item: CatalogCardItem) {
  return [item.category, item.sub_category].some(value => whiskyCategories.has(value.toLowerCase().replace(/[\s_-]/g, "")));
}
function valid(value: number | null): value is number { return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 5; }
export function recentPrice(item: CatalogCardItem, now: number) {
  const prices = item.vendors.filter(v => { const time = Date.parse(v.crawled_at); return Number.isFinite(v.current_price) && v.current_price > 0 && Number.isFinite(time) && time <= now && now - time <= STALE_PRICE_DAYS * 86_400_000; }).map(v => v.current_price);
  return prices.length ? Math.min(...prices) : null;
}
const labels: Record<FlavorAxis, string> = { sweet: "단맛", smoky: "훈연향", fruity: "과일향", body: "바디" };
export function recommendPairings(items: readonly CatalogCardItem[], options: PairingOptions, now: number): PairingResult {
  const food = (options.food ? FOODS.find(f => f.id === options.food) : resolveFood(options.q)) ?? null;
  const base = { food, suggestions: food ? [] : suggestFoods(options.q), rule_version: RULE_VERSION };
  if (!food) return { ...base, items: [], total: 0 };
  const targets = { ...food.targets };
  if (options.sauce === "sweet") targets.sweet = [3, 5];
  if (options.sauce === "hot") { targets.smoky = [0, 1]; targets.body = [1, 3]; }
  const scored: { item: PairingItem; score: number }[] = [];
  const seen = new Set<number>();
  for (const liquor of items) {
    if (seen.has(liquor.id) || !isWhisky(liquor)) continue;
    seen.add(liquor.id);
    // 혼재한 과거 100점 척도를 숫자만으로 추정해 자동 변환하지 않는다.
    if (FLAVOR_AXES.some(axis => liquor[axis] !== null && !valid(liquor[axis]))) continue;
    const axes = FLAVOR_AXES.filter(axis => valid(liquor[axis]));
    if (axes.length < 3 || food.required.some(axis => !valid(liquor[axis]))) continue;
    // 담백한 회의 섬세한 풍미를 덮는 강한 훈연은 다른 축 점수로 상쇄하지 않는다.
    if (food.group === "fish" && food.targets.smoky[1] <= 1 && (liquor.smoky as number) > 2) continue;
    if (options.peat === "no" && (!valid(liquor.smoky) || liquor.smoky > 1)) continue;
    const price = recentPrice(liquor, now);
    if (options.budget !== "all" && (price === null || price > Number(options.budget))) continue;
    let weightSum = 0;
    let distance = 0;
    const matching: string[] = [];
    for (const axis of axes) {
      const value = liquor[axis] as number;
      const [min, max] = targets[axis];
      const weight = food.required.includes(axis) ? 2 : 1;
      weightSum += weight;
      const gap = Math.max(min - value, value - max, 0);
      distance += weight * gap / 5;
      if (gap === 0) matching.push(`${labels[axis]} ${value.toFixed(1)}/5`);
    }
    const score = 1 - distance / weightSum;
    if (score < 0.65) continue;
    const reasons = [`${food.name}에 설정한 향미 범위와 ${matching.slice(0, 2).join(" · ") || "전체 향미의 균형"}이 가까워요.`];
    if (options.sauce === "sweet") reasons.push("달콤한 양념에 맞춰 단맛 범위를 높였어요.");
    if (options.sauce === "hot") reasons.push("매운 양념은 취향 차이가 커서 약한 훈연과 가벼운 바디를 우선했어요.");
    scored.push({ score, item: { liquor, reasons, basis: "style", price_unverified: price === null } });
  }
  scored.sort((a, b) => b.score - a.score || a.item.liquor.id - b.item.liquor.id);
  return { ...base, items: scored.slice(0, 20).map(entry => entry.item), total: scored.length };
}
