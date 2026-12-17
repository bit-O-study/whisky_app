# 진행

## 2026-12-17

- 등록 판정 보강과 워크플로 모드(discover, register_plan, register_apply)를 구현했다. `node --test scripts/adb/` 32개 통과.
- 10/15 수집 30개로 계획을 재현: 신규23, 기존3(이미 등록된 1182~1184), 브랜디 보류3, 링크 없음 보류1.
- 이 PC에서는 운영 DB 조회, 서버 SSH, `gh`를 쓸 수 없어 실제 수집·등록은 실행하지 않았다. main 반영 후 GitHub Actions 수동 실행이 필요하다.
