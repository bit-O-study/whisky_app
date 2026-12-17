# 계획

1. `register-products.mjs`: 일반어(싱글몰트, 위스키, 스카치, 버번 등)와 앞의 "더"를 뺀 이름이 같고 용량이 같으면 기존 상품으로 본다. 비위스키 이름은 `review_not_whisky`로 보류한다. DB 접근은 `database.mjs`(WHISKY_ENV_FILE)로 통일한다.
2. `Registered ADB prices` 워크플로에 모드 추가
   - `discover`: `collect.mjs --links --resume --sort sales --sources EMART,TRADERS --max-pages 2000`. 체크포인트는 체크아웃 밖 `RUNNER_WORKSPACE/whisky-adb-discovery`에 두어 다음 실행이 이어서 수집한다.
   - `register_plan`: DB 쓰기 없이 등록 계획 요약을 아티팩트로 올린다.
   - `register_apply`: 신규만 삽입하고 기존 상품엔 빠진 이마트 링크만 연결한 뒤 재조회한다.
3. 실행 순서: discover(필요 시 반복) → register_plan 검토 → register_apply. 04시 가격 예약과 동시에 실행하지 않는다.
4. 디바이스: 로그인 검증된 USB 실기기를 우선한다. 에뮬레이터는 서버 BIOS 가상화가 꺼져 있어(feasibility 문서) 현장 설정 후에만 가능하다.
