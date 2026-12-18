import type { FlavorAxis } from "../../catalog/model/catalog";

export const RULE_VERSION = "2026-12-17-beta-1";
type Range = readonly [number, number];
export interface Food {
  id: string;
  name: string;
  group: string;
  aliases: readonly string[];
  targets: Record<FlavorAxis, Range>;
  required: readonly FlavorAxis[];
  note: string;
}
export const FOOD_GROUPS = [
  { id: "fish", name: "회 · 해산물", food_id: "sashimi" },
  { id: "meat", name: "육류 · 구이", food_id: "meat" },
  { id: "poultry", name: "닭고기 · 치킨", food_id: "chicken" },
  { id: "fried", name: "튀김", food_id: "tempura" },
  { id: "cheese", name: "치즈", food_id: "cheese" },
  { id: "dessert", name: "디저트", food_id: "chocolate" },
  { id: "korean", name: "한식 · 양념", food_id: "bulgogi" },
  { id: "snack", name: "가벼운 안주", food_id: "nuts" },
] as const;
function food(id: string, name: string, group: string, aliases: string[], values: readonly [Range, Range, Range, Range], note: string, required: FlavorAxis[] = ["body", "smoky"]): Food {
  const [sweet, smoky, fruity, body] = values;
  return { id, name, group, aliases, targets: { sweet, smoky, fruity, body }, required, note };
}
const light = [[1, 3], [0, 1], [2, 5], [0, 2]] as const;
const oily = [[1, 3], [0, 2], [2, 4], [2, 3.5]] as const;
const roast = [[2, 4], [0, 3], [1, 4], [2.5, 5]] as const;
const sweet = [[3, 5], [0, 2], [2, 5], [2.5, 5]] as const;
const rich = [[2, 5], [0, 3], [1, 4], [3, 5]] as const;
// 편집 가설. 시식/전문가 검수 완료를 의미하지 않는다. 상품을 하드코딩하지 않는다.
export const FOODS: readonly Food[] = [
  food("sashimi", "회", "fish", ["사시미", "생선회", "해산물"], light, "담백한 흰살 회 기준입니다. 연어회나 양념을 선택하면 조건이 달라져요."),
  food("salmon", "연어회", "fish", ["연어", "연어사시미"], oily, "지방감 있는 생선 기준입니다. 훈제 연어와는 다르게 골라요."),
  food("flatfish", "광어회", "fish", ["광어"], light, "소금이나 간장을 곁들인 담백한 회 기준입니다."),
  food("tuna", "참치회", "fish", ["참치"], oily, "기름진 부위를 기준으로 적당한 바디를 탐색해요."),
  food("shrimp", "새우구이", "fish", ["새우", "해산물구이"], oily, "소금구이 기준입니다. 달콤한 소스는 따로 선택해주세요."),
  food("meat", "육류", "meat", ["고기", "고기구이"], roast, "기본 구이 기준입니다. 소고기·삼겹살 등으로 좁혀보세요."),
  food("steak", "소고기", "meat", ["스테이크", "소고기구이", "쇠고기"], roast, "소금·후추 구이 기준으로 풍미의 강도를 맞춰요."),
  food("pork", "삼겹살", "meat", ["돼지고기", "돼지고기구이"], oily, "양념하지 않은 구이 기준입니다. 쌈장이나 소스는 별도로 고려해주세요."),
  food("lamb", "양고기", "meat", ["양꼬치", "양갈비"], rich, "향신료를 적게 쓴 구이 기준입니다."),
  food("barbecue", "바비큐", "meat", ["바베큐", "bbq"], [[2, 4], [1, 4], [1, 3], [3, 5]], "불향이 있는 구이를 기준으로 탐색해요."),
  food("chicken", "치킨", "poultry", ["후라이드", "후라이드치킨", "닭고기"], oily, "후라이드 기준입니다. 양념치킨은 소스 조건을 바꿔보세요."),
  food("roast-chicken", "닭구이", "poultry", ["로스트치킨", "구운치킨"], roast, "담백한 구이 기준입니다."),
  food("sweet-chicken", "양념치킨", "poultry", [], sweet, "달콤한 양념 기준입니다. 매운 양념이면 선택 조건을 변경해주세요."),
  food("duck", "오리구이", "poultry", ["오리고기"], rich, "양념하지 않은 구이 기준입니다."),
  food("tempura", "튀김", "fried", ["덴푸라", "야채튀김"], light, "담백한 튀김 기준으로 가벼운 스타일을 찾아요."),
  food("pork-cutlet", "돈가스", "fried", ["돈까스", "돈카츠"], oily, "소스를 적게 곁들인 튀김 기준입니다."),
  food("fries", "감자튀김", "fried", ["프렌치프라이"], light, "소금 간을 한 감자튀김 기준입니다."),
  food("cheese", "치즈", "cheese", [], oily, "부드러운 치즈 기준입니다. 숙성 치즈는 체다로 좁혀보세요."),
  food("cheddar", "체다치즈", "cheese", ["체다", "숙성치즈"], rich, "풍미가 진한 숙성 치즈 기준입니다."),
  food("brie", "브리치즈", "cheese", ["브리", "카망베르"], oily, "부드럽고 크리미한 치즈를 기준으로 골라요."),
  food("chocolate", "초콜릿", "dessert", ["다크초콜릿", "초콜렛", "디저트"], sweet, "다크 초콜릿 기준입니다. 우유·과일 디저트와는 다르게 골라요."),
  food("vanilla", "바닐라 아이스크림", "dessert", ["아이스크림"], [[2, 4], [0, 1], [2, 4], [1, 3]], "바닐라 디저트의 부드러운 풍미를 기준으로 탐색해요."),
  food("cake", "치즈케이크", "dessert", ["케이크"], sweet, "과일 토핑 없는 기본 치즈케이크 기준입니다."),
  food("bulgogi", "불고기", "korean", ["한식"], sweet, "달콤한 간장 양념 기준입니다."),
  food("galbi", "양념갈비", "korean", ["갈비", "갈비구이"], sweet, "달콤한 간장 양념과 구운 풍미를 함께 고려해요."),
  food("jeyuk", "제육볶음", "korean", ["제육", "매운고기"], [[2, 4], [0, 1], [2, 4], [1, 3]], "매운맛은 취향 차이가 큽니다. 강한 훈연을 피하는 출발점이에요."),
  food("jeon", "전", "korean", ["파전", "부침개"], oily, "담백한 부침개 기준입니다. 김치전 등은 양념 조건을 고려해주세요."),
  food("nuts", "견과류", "snack", ["아몬드", "땅콩", "안주"], oily, "소금 간이 약한 볶은 견과류 기준입니다."),
  food("jerky", "육포", "snack", [], rich, "짭짤한 육포 기준입니다. 단맛이 강하면 소스를 조정해주세요."),
  food("fruit", "과일", "snack", ["사과", "배"], light, "사과·배 같은 산뜻한 과일 기준입니다."),
];
export const normalizeFoodQuery = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "").trim();
export function resolveFood(query: string) {
  const value = normalizeFoodQuery(query);
  return value ? FOODS.find(item => [item.name, ...item.aliases].some(alias => normalizeFoodQuery(alias) === value)) : undefined;
}
export function suggestFoods(query: string) {
  const value = normalizeFoodQuery(query);
  return value ? FOODS.filter(item => [item.name, ...item.aliases].some(alias => normalizeFoodQuery(alias).includes(value))).slice(0, 6) : [];
}
