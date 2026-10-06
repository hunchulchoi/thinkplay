# ThinkPlay Pad Demo

위시켓 158903 지원을 위한 자체 제작 5×5 조작 퍼즐 스파이크입니다. 실제 교구 자료와 규칙을 반영하기 전의 화면이며, 교육 효과를 입증하는 콘텐츠는 아닙니다.

## 시작하기

```sh
npm install
npm run dev
```

브라우저에서 표시된 주소를 열고 퍼즐을 고릅니다. 조각이나 번호를 선택한 뒤 빈칸을 누르거나, 조각을 끌어서 놓을 수 있습니다. 조각 위 흰 선을 시작에서 끝까지 연결하세요. 돌릴 수 있는 조각을 선택하면 회전 버튼이 나타납니다. 길이 완성되면 자동으로 축하 소리와 폭죽이 나오며, 상단 스피커 버튼으로 효과음을 끌 수 있습니다. 기본 화면은 SVG이고, PixiJS 비교 렌더러는 코드에 별도로 남아 있습니다.

## 확인 명령

```sh
npm test
npm run lint
npm run build
npm run test:e2e
# Docker 실행 후 운영 nginx 응답 확인 (dist 빌드 필요)
node --test tests/http-routing.node.mjs
```

브라우저 테스트는 설치된 Google Chrome을 기본으로 사용합니다. 별도 Chromium을 쓰려면 `npx playwright install chromium` 후 `PLAYWRIGHT_CHANNEL=chromium npm run test:e2e`를 실행합니다. 문제 완료 흐름, 선택/키보드/드래그, 취소·리사이즈, 회전 복구, 늦은 로딩 응답과 화면별 조각 잘림을 확인합니다.

Safari 엔진 오디오 검증: `npx playwright install webkit` 후 `PLAYWRIGHT_BROWSER=webkit npm run test:e2e`를 실행합니다. 데스크톱 WebKit 자동화와 실제 iPad 검증은 구분합니다.

## 기술 문서

- [PRD](docs/PRD.md)
- [개발 계획](docs/demo-mvp-development-plan.md)
- [D01 화면 흐름과 데모 규칙](docs/demo-mvp-design.md)
- [D02 렌더링·입력 스파이크](docs/d02-tech-spike.md)
- [문제 데이터 계약](docs/problem-data-contract.md)
- [자체 문제 PZ01~PZ03](docs/sample-problems.md)
- [Plane 이슈·페이지 링크](docs/plane-demo-mvp-links.md)
- [UX01 조작·피드백 개선](docs/ux-improvements.md)
- [UX02 큰 터치 보드·놀이 디자인](docs/ux-touch-design.md)
- [UX03 터치 효과음·자동 완성 축하](docs/ux-sound-celebration.md)
- [Plane 버그 6개 수정·검증](docs/issue-fixes.md)
- [운영 HTTP 응답·404 검증](docs/http-routing-fix.md)

실제 iPad/Android 태블릿 검증은 아직 완료되지 않았습니다. 수행 전 Safari/Chrome 호환성을 보장하지 않습니다.
