# 지원용 데모 진행 검증

검증일: 2026-10-06

- 최초 계획: 모듈 6개, 이슈 18개와 PRD/개발 계획을 Plane에 생성하고 이슈별 모듈 연결 확인.
- COGDEV-1(D01): 와이어프레임·상태 흐름·3개 문제 목표·판정 truth table을 문서화, Plane activity 기록 및 Done 상태 확인.
- COGDEV-2(D02): React/Vite SVG·PixiJS 비교 스파이크, 공통 drag session 구현. 7개 unit test 통과, lint/build 통과, Plane 페이지·activity 기록 및 Done 상태 확인.
- 실기기 Safari/Chrome의 포인터 캡처와 성능 QA는 아직 수행하지 않았으며 D15 범위로 남아 있다.
- COGDEV-3(D03): 문제·세션·판정 TS 계약과 데이터 문서 작성, session 초기화 단위 테스트 추가. 8개 test, lint/build 통과. Plane 문서·activity 및 Done 상태 기록.
- COGDEV-4~9 구현 진행: 보드 렌더링, drag/snap/충돌, 회전, 취소 복구, 연결 판정 및 runtime JSON loader. 현재 44개 테스트, lint/build 통과. 실제 태블릿 테스트는 D15에 남아 있다.
- COGDEV-10: PZ01~03 JSON 문제, 참조 답안과 오답 fixture 작성. 전체 콘텐츠 검증 통과. 47개 테스트, lint/build 통과. Plane 문서 및 Done 기록.
- COGDEV-11: 환영·목록·퍼즐·완료 화면, 정답 확인/재시도/다음/초기화, 문제 로딩 오류 복귀를 앱에 통합. 51개 테스트, lint/build 통과.
- COGDEV-12: 가로/세로 레이아웃, 낮은 높이의 landscape 압축 규칙, 48px 조작 버튼, 배치 유지형 resize 복구 및 색상 외 미리보기 테두리를 적용. 51개 테스트, lint/build 통과. 실기기 orientation 변경은 D15에서 검증 예정.
- COGDEV-13: 닫을 수 있는 한 화면 조작 안내, 비처벌 재시도 문구, 짧은 성공 모션 및 reduced-motion 지원 적용. 기존 51개 테스트, lint/build 통과.
- COGDEV-14: PZ01~03 schema·reference solution과 앱 세션의 오답 보존/수정/성공/다음/완료 연동 통합 테스트 추가. 경계·충돌·회전·연결·복수 해답 회귀 테스트 포함 52개 테스트(10개 파일), lint/build 통과.
- COGDEV-15: 기기별 QA 실행표와 100회 조작/방향전환 절차를 준비했다. 현재 iPad/Android 실기기 미접속으로 측정은 미실행이며 Plane 상태는 In Progress로 유지한다. [QA 기록](./d15-device-qa.md)
- PZ02 콘텐츠 보정: 회전해도 모양 변화가 없던 1칸 조각을 세로 2칸 조각으로 수정. 0° 세로·90° 가로 형태와 회전 정답/무회전 오답을 자동 검증. 전체 52개 테스트 통과.
- COGDEV-19(UX01): 연결선/회전 가시화, 선택·탭·키보드·드래그 조작과 반응형 트레이, 진행/판정 안내 개선. 56개 모델 테스트와 Chrome E2E 12개, lint/build 통과. 3개 viewport 및 1024×768 주요 버튼 노출 확인, 리뷰 발견 회귀 2개 수정 후 재검토 통과. [검증 상세·화면](./ux-improvements.md)
- COGDEV-20(UX02): 보드 확대·64px 버튼·아기자기한 놀이 디자인. 글꼴 로딩 뒤 셀 크기와 터치 선택/회전/배치/회수 검증. 5조각 가로 버튼 겹침 회귀를 수정했다. 57개 unit, Chrome E2E 14개, lint/build 통과. [측정값·화면](./ux-touch-design.md)
- COGDEV-21(UX03): 터치 효과음·자동 정답 폭죽. 67 unit,Chrome/WebKit 각각18 E2E 및 비영 오디오 신호 확인. stale resume 실패 경합 수정, 음소거 저장·백그라운드 복귀·자동 성공/수동 힌트 검증. [상세](./ux-sound-celebration.md)
- COGDEV-22(UX04): 토끼 SVG/PNG/ICO와 Apple touch icon 추가. Chrome/WebKit에서 head 링크·정적 이미지 응답·디코딩 크기 확인, lint/build 통과. [파비콘](./favicon.md)

## Plane 상태 대조 (v0.4.1)
전체29개 중18Done/3In Progress/7Todo/1Cancelled. D16배포·게이트와D18문서·인도는부분진행으로갱신. 새버그6개 재현및우선순위/모듈연결,절전대기1개는사용자정상확인후Cancelled유지. [상세](./plane-status-audit.md) · [공개URL관찰](./plane-status-audit-evidence.json). 실기기QA와시연영상은미완료다.

## v0.4.2 Plane 버그 6개 수정

COGDEV-23·25~29 소스 수정 및 검증 완료. 도움말·진행 보호·빈 트레이·격자 중심 폭죽·고지·정적 HTTP 응답을 수정했다. 단위 67개, Chrome/WebKit 각29개, 실제 nginx HTTP 10개, lint/build 통과. 독립 리뷰의 비동기 진행 유실도 실패 회귀 테스트부터 수정하고 재검수했다. v0.4.2 공개 태그 배포 후 Chrome/WebKit 터치 모드의 세 화면 크기에서 동작과 HTTP 상태를 확인했다. 버그 6개 Done, 전체29개 상태: Done24 / In Progress3 / Todo1 / Cancelled1. 실기기·지원 자료·통합 인도의 남은 완료 기준은 유지. [상세 구현·검증](./issue-fixes.md)
