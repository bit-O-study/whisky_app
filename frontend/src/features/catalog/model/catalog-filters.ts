import type { CatalogCardItem } from "./catalog";
import { ageYears } from "./catalog-search";
import { priceSummary } from "./liquor-detail";
export const SOURCE_LABELS: Record<string, string> = { EMART: "이마트", LOTTEON: "롯데온", EMART_TRADERS: "트레이더스", COSTCO: "코스트코" };
export const sourceLabel = (source: string) => SOURCE_LABELS[source] ?? source;
const CATEGORY_LABELS: Record<string, string> = {
  singlemalt: "싱글몰트", blended: "블렌디드", blendedmalt: "블렌디드 몰트",
  singlegrain: "싱글그레인", bourbon: "버번", rye: "라이 위스키",
  whisky: "위스키", whiskey: "위스키", vodka: "보드카", gin: "진",
  rum: "럼", brandy: "브랜디", cognac: "코냑", sake: "사케",
  tequila: "테킬라", liqueur: "리큐르", wine: "와인", beer: "맥주",
};
export function categoryLabel(category: string) {
  const value = category.trim();
  const normalized = value.toLowerCase().replace(/[\s_-]+/g, "");
  if (!normalized || normalized === "unknown") return "";
  return CATEGORY_LABELS[normalized] ?? Object.values(CATEGORY_LABELS).find(label => label.replace(/\s+/g, "") === normalized) ?? value;
}
function itemCategory(item: CatalogCardItem) {
  return categoryLabel(item.sub_category || "") || categoryLabel(item.category);
}
export interface CatalogFilters { category: string; volume: string; source: string; price: string; age: string; discount: boolean }
export const EMPTY_FILTERS: CatalogFilters = { category: "", volume: "", source: "", price: "", age: "", discount: false };

/** 화면에 보이는 최저가(최근 30일 우선). 카드·정렬·가격대 필터가 같은 값을 쓴다. */
export const shownPrice = (item: CatalogCardItem) => priceSummary(item.vendors).hero?.current_price ?? item.lowest_price ?? 0;

export const PRICE_BANDS = [
  { value: "under3", label: "3만 원 미만", min: 1, max: 30000 },
  { value: "3to5", label: "3~5만 원", min: 30000, max: 50000 },
  { value: "5to10", label: "5~10만 원", min: 50000, max: 100000 },
  { value: "10to20", label: "10~20만 원", min: 100000, max: 200000 },
  { value: "20to50", label: "20~50만 원", min: 200000, max: 500000 },
  { value: "over50", label: "50만 원 이상", min: 500000, max: Number.POSITIVE_INFINITY },
] as const;

export const AGE_BANDS = [
  { value: "nas", label: "숙성 표기 없음", test: (age: number | null) => age === null },
  { value: "le12", label: "12년 이하", test: (age: number | null) => age !== null && age <= 12 },
  { value: "13to18", label: "13~18년", test: (age: number | null) => age !== null && age >= 13 && age <= 18 },
  { value: "19plus", label: "19년 이상", test: (age: number | null) => age !== null && age >= 19 },
] as const;

/** 판매처 중 하나라도 정상가보다 낮게 팔면 할인 중. */
export const isDiscounted = (item: CatalogCardItem) => item.vendors.some(vendor => vendor.current_price > 0 && vendor.original_price > vendor.current_price);

export function filterCatalog(items: CatalogCardItem[], filters: CatalogFilters) {
  const band = PRICE_BANDS.find(entry => entry.value === filters.price);
  const age = AGE_BANDS.find(entry => entry.value === filters.age);
  return items.filter(item => (!filters.category || itemCategory(item) === categoryLabel(filters.category)) &&
    (!filters.volume || String(item.volume) === filters.volume) &&
    (!filters.source || item.vendors.some(vendor => vendor.source === filters.source)) &&
    (!band || (shownPrice(item) >= band.min && shownPrice(item) < band.max)) &&
    (!age || age.test(ageYears(item.name))) &&
    (!filters.discount || isDiscounted(item)));
}

/** 결과 위에 보여 줄 선택된 조건 칩. */
export function activeFilterChips(filters: CatalogFilters) {
  const chips: { key: keyof CatalogFilters; label: string }[] = [];
  if (filters.category) chips.push({ key: "category", label: categoryLabel(filters.category) });
  if (filters.volume) chips.push({ key: "volume", label: Number(filters.volume).toLocaleString() + "ml" });
  if (filters.source) chips.push({ key: "source", label: sourceLabel(filters.source) });
  if (filters.price) chips.push({ key: "price", label: PRICE_BANDS.find(entry => entry.value === filters.price)?.label ?? filters.price });
  if (filters.age) chips.push({ key: "age", label: AGE_BANDS.find(entry => entry.value === filters.age)?.label ?? filters.age });
  if (filters.discount) chips.push({ key: "discount", label: "할인 중" });
  return chips;
}
export function catalogFilterOptions(items: CatalogCardItem[]) {
  return {
    categories: [...new Set(items.map(itemCategory).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko")),
    volumes: [...new Set(items.map(item => item.volume).filter(value => value > 0))].sort((a, b) => a - b),
    sources: [...new Set(items.flatMap(item => item.vendors.map(vendor => vendor.source)))].sort(),
  };
}
export function checkedAt(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return "확인 시각 미제공";
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}
