# 음식 기반 위스키 탐색 제안

상태: 제안 / 운영 미구현. 2026-12-17.

## 목적과 흐름
음식 분류(회·육류) 또는 음식명(연어회·삼겹살)으로 시작해 조리법·소스·피트 취향·예산을 좁히고, 근거를 확인한 뒤 기존 상품 상세와 판매처 가격 비교로 이동한다. 첫 출시는 위스키만 대상으로 한다.

## 제안 계약
- 음식 사전과 동의어로 정규화하고 모호한 음식은 후보 선택을 제공한다.
- 검수된 규칙이 sweet, smoky, fruity, body 목표 구간과 상품 특성을 매칭한다. 결측을 0으로 채우지 않는다.
- 최소 3개 축 및 음식별 핵심 축이 확인된 상품에만 자동 점수를 계산한다. 직접 검수 매핑은 별도 근거를 표시한다.
- 피트 기피와 예산은 명시적 필터이며 결과가 없어도 자동 완화하지 않는다.
- 등록된 liquor_id만 추천하고 카드 1장=liquor, vendors[] 계약을 유지한다. 기존 가격 신선도 정책을 재사용한다.
- 추천 설명은 검수 추천/스타일 기반을 구분하며 점수를 확률처럼 표시하지 않는다.
- 읽기는 Next.js 서버에서 수행하고 features/food-pairing/{ui,model,api}로 책임을 분리한다.
- 음식/동의어/추천규칙/검수된 음식–상품 매핑에 출처·버전·검수일을 저장한다. 크롤러 적재와 편집값은 분리한다.

## 출시 제안
음식 30개와 8개 분류, 음식당 검수 후보 최소 3개를 목표로 한다. 대표 질의 50개, 필터 위반 0건, 검수자 2명의 Top 3 수용률 80%를 제안 기준으로 둔다. 수치는 검증된 성과가 아니다.
개발자 1명과 검수자 협업으로 9–14 작업일을 추정하며 데이터 보강과 시식 섭외는 별도다.

## 현황과 한계
현행 catalog-browse-and-search.md는 추천을 비범위로 명시하지만 작업 트리에는 FlavorRecommendations가 있다. 본 제안은 현행 계약을 자동 변경하지 않는다. 운영 DB 특성 척도와 커버리지는 구현 전에 확인해야 한다.

## 상세 보고서
- [인터랙티브 웹 보고서](https://whisky-food-pairing-report-dec17.happy-birch-6426.chatgpt.site) — 소유자 비공개 Sites
- 독립 소스: reports/food-pairing-site (별도 Sites Git 저장소)
- 데모는 가상 스타일 예시이며 실제 상품·재고·가격 조회가 아니다.
- 참고: [Deanston](https://deanstonmalt.com/en-us/blogs/news/whisky-and-food-pairing), [Drinks Ireland](https://www.ibec.ie/drinksireland/irish-whiskey/campaigns/depth-and-diversity/irish-whiskey-and-food-pairings). 한국 음식별 규칙은 검수 전 가설이다.
