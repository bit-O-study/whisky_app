# 음식 추천 읽기 모델
- 브라우저는 음식/조건만 API에 전달하고 DB 접근은 Next.js 서버에 둔다.
- 후보는 기존 fetchCatalogPageFromServer를 100개 단위로 끝까지 조회, ID 중복 제거. 50페이지 초과 또는 오류시 부분 성공 금지. unstable_cache 300초, rule version을 응답에 포함.
- `model/foods`는 버전 관리된 음식 사전, 동의어, 0~5 목표 구간과 필수 축. `model/pairing`은 검증/해석/필터/점수/이유 생성. `api/pairing-server`는 조회만 담당.
- 응답: food, suggestions, items[{liquor, reasons, basis, price_unverified}], total, rule_version. liquor와 vendors[] 기본 계약 유지.
- 입력 q <= 80자, food는 사전 ID, sauce/peat/budget 열거형. 잘못된 입력은 400, 데이터 조회 실패는 내부 오류 상세 없는 503.
- 음식과 필터는 URL query로 복원. UI는 fetch AbortController와 alive guard로 응답 경합 차단. 상태 메시지를 aria-live로 알린다.
- 향미 0~100 데이터를 숫자만으로 추정 변환하지 않는다. 0~5 외 값이 있는 상품은 제외하여 혼합 척도 왜곡 방지. 모든 값이 5 이하인 구형 행의 척도는 구분할 수 없어 운영 검수 필요.
- 기존 데이터/카드 재사용이므로 새로운 테이블/RLS/CORS 설정 없음. 가격 확인 시각 없는 상품은 예산 필터 통과 불가.
