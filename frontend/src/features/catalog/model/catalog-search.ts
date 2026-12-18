import type { CatalogCardItem } from "./catalog";

/** 검색 비교용 표기: 호환 문자 정리, 소문자, 공백·기호 제거. */
export function searchKey(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s'’`".,·&()[\]\-_/]+/g, "");
}

/**
 * 브랜드 별칭 사전. 첫 값이 카탈로그 표기이고, 나머지는 흔한 다른 표기·영문 이름이다.
 * 상품명 자체가 섞여 있는 경우(맥네어스럼릭/멕네어스럼릭)도 서로 찾히게 둔다.
 */
export const BRAND_ALIASES: readonly (readonly string[])[] = [
  ["맥캘란", "맥켈란", "멕캘란", "macallan"],
  ["글렌피딕", "글렌피디크", "glenfiddich"],
  ["조니워커", "죠니워커", "조니워크", "johnniewalker", "johnnywalker"],
  ["맥네어스럼릭", "멕네어스럼릭", "mcnairsrumlick", "macnairs"],
  ["발베니", "balvenie"],
  ["글렌리벳", "글렌리베트", "glenlivet"],
  ["글렌모렌지", "글렌모랜지", "glenmorangie"],
  ["글렌알라키", "글렌알러키", "glenallachie"],
  ["글렌드로낙", "글렌드로넉", "glendronach"],
  ["글렌그란트", "glengrant"],
  ["글렌로티스", "glenrothes"],
  ["와일드터키", "wildturkey"],
  ["잭다니엘", "잭다니엘스", "jackdaniels", "jackdaniel"],
  ["버팔로트레이스", "버팔로", "buffalotrace"],
  ["메이커스마크", "makersmark"],
  ["우드포드리저브", "woodfordreserve"],
  ["짐빔", "jimbeam"],
  ["블랑톤", "블랑톤스", "blantons"],
  ["라프로익", "laphroaig"],
  ["라가불린", "lagavulin"],
  ["아드벡", "ardbeg"],
  ["탈리스커", "talisker"],
  ["보모어", "bowmore"],
  ["부나하벤", "bunnahabhain"],
  ["브룩라디", "bruichladdich"],
  ["하이랜드파크", "highlandpark"],
  ["달모어", "dalmore"],
  ["아란", "arran"],
  ["카발란", "kavalan"],
  ["야마자키", "야마사키", "yamazaki"],
  ["히비키", "hibiki"],
  ["하쿠슈", "hakushu"],
  ["산토리", "suntory"],
  ["닛카", "nikka"],
  ["제임슨", "jameson"],
  ["시바스리갈", "시바스", "chivasregal", "chivas"],
  ["로얄살루트", "royalsalute"],
  ["발렌타인", "ballantines", "ballantine"],
  ["듀어스", "dewars"],
  ["몽키숄더", "monkeyshoulder"],
  ["올드풀트니", "oldpulteney"],
  ["발블레어", "balblair"],
  ["싱글톤", "singleton"],
];

const ALIAS_INDEX = new Map<string, readonly string[]>();
for (const group of BRAND_ALIASES) for (const alias of group) ALIAS_INDEX.set(searchKey(alias), group.map(searchKey));

/** 입력 한 단어가 찾을 수 있는 표기들(자기 자신 + 같은 브랜드의 다른 표기). */
function tokenVariants(token: string) {
  const exact = ALIAS_INDEX.get(token);
  if (exact) return exact;
  // 앞부분만 입력해도(예: "macal") 영문·한글 별칭을 찾는다. 짧은 단어는 오탐이 많아 3글자 이상만.
  if (token.length >= 3) {
    for (const [alias, group] of ALIAS_INDEX) if (alias.startsWith(token)) return [token, ...group];
  }
  return [token];
}

function haystack(item: CatalogCardItem) {
  return searchKey([item.name, item.brand, item.category, item.sub_category, item.country].filter(Boolean).join(" "));
}

/** 0이면 불일치. 상품명이 검색어로 시작하면 더 높게, 모든 단어가 들어 있으면 일치. */
export function searchScore(item: CatalogCardItem, query: string) {
  const tokens = query.split(/\s+/).map(searchKey).filter(Boolean);
  if (!tokens.length) return 1;
  const text = haystack(item);
  const name = searchKey(item.name);
  const whole = searchKey(query);
  // 띄어쓰기만 다른 경우("조니 워커")는 붙인 검색어로도 확인한다.
  const allTokens = tokens.every(token => tokenVariants(token).some(variant => text.includes(variant)));
  if (!allTokens && !tokenVariants(whole).some(variant => text.includes(variant))) return 0;
  if (name.startsWith(whole) || tokenVariants(tokens[0]).some(variant => name.startsWith(variant))) return 3;
  return name.includes(whole) ? 2 : 1;
}

export function searchCatalog(items: CatalogCardItem[], query: string) {
  if (!query.trim()) return items;
  return items
    .map((item, index) => ({ item, index, score: searchScore(item, query) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(entry => entry.item);
}

/** 입력창 아래 자동완성: 일치하는 브랜드(별칭 포함)와 상위 상품. */
export function searchSuggestions(items: CatalogCardItem[], query: string, limit = 5) {
  const whole = searchKey(query);
  if (!whole) return { brands: [], products: [] };
  const brands = BRAND_ALIASES.filter(group => group.some(alias => searchKey(alias).startsWith(whole) || whole.startsWith(searchKey(alias))))
    .map(group => ({ label: group[0], english: group.find(alias => /^[a-z]/.test(alias)) ?? "", count: items.filter(item => searchKey(item.name).includes(searchKey(group[0]))).length }))
    .filter(brand => brand.count > 0)
    .slice(0, 3);
  return { brands, products: searchCatalog(items, query).slice(0, limit) };
}

/** 상품명의 숙성년수(예: "15년"). 2014 같은 빈티지 연도는 제외한다. */
export function ageYears(name: string) {
  const match = name.match(/(?<!\d)(\d{1,2})\s*년/);
  return match ? Number(match[1]) : null;
}
