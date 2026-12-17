# 진행

## 2026-12-17

- 등록 판정 보강과 워크플로 모드(discover, register_plan, register_apply)를 구현했다. `node --test scripts/adb/` 32개 통과.
- 10/15 수집 30개로 계획을 재현: 신규23, 기존3(이미 등록된 1182~1184), 브랜디 보류3, 링크 없음 보류1.
- 이 PC에서는 운영 DB 조회, 서버 SSH, `gh`를 쓸 수 없어 실제 수집·등록은 실행하지 않았다. main 반영 후 GitHub Actions 수동 실행이 필요하다.

## 2026-12-17 서버 에뮬레이터 시험

- 운영 DB는 10/31부터 자체 서버로 이전됐다. 로컬 `frontend/.env.local`의 Supabase 값은 더 이상 쓰지 않는다.
- 이 브랜치는 origin/main(bdffe7c) 위로 옮겼다. 원래 작업 폴더 main의 2416dd8은 그 위에 다른 문서 커밋이 쌓여 있어 그대로 두었다.
- 서버 `C:/services/Bit-O/tools/whisky-adb/scripts/adb`에 추가: `run-google-discovery.mjs`(운영 실행기 복사본, 수집 단계만 `collect.mjs --links`로 바꿈, 같은 잠금 사용, 최대 화면 0이면 `ui-texts.mjs` 진단), `ui-texts.mjs`, `register-missing-products.mjs`. 운영 예약 wrapper와 `run-google-collection.mjs`는 바꾸지 않았다. `collect.mjs`·`popup.mjs`는 이 브랜치 버전으로 교체했고 원본은 `*.before-discovery-20261217`로 백업했다.
- 앱 첫 화면의 광고 팝업과 알림 동의 팝업을 닫도록 수집기를 고쳤다(알림은 '나중에 받을게요').
- 와인그랩 진입 시 '본인확인(만 19세 이상, 연 1회 휴대폰 인증)' 화면이 떠 목록 수집이 막힌다. 가격 갱신은 상품 상세 링크로 들어가 이 화면을 거치지 않는다.
- 서버 USB 휴대폰 R39N505CG5Z는 연결됐지만 `unauthorized`. 다음 단계: 휴대폰에서 USB 디버깅 허용 또는 에뮬레이터에서 본인확인 완료. 수집·등록·DB 쓰기는 0건.
- 에뮬레이터 실행 6회 모두 종료 정리 `verified-stopped`(겹침 거부 1회는 시작 전 중단).
