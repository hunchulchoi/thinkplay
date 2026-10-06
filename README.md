# ThinkPlay Pad Demo

위시켓 158903 지원을 위한 자체 제작 5×5 조작 퍼즐 스파이크입니다. 실제 교구 자료와 규칙을 반영하기 전의 화면이며, 교육 효과를 입증하는 콘텐츠는 아닙니다.

## 시작하기

```sh
npm install
npm run dev
```

브라우저에서 표시된 로컬 주소를 열고 보드 아래 트레이의 주황색 조각을 드래그해 봅니다. 렌더링 비교에서 SVG 또는 PixiJS를 고를 수 있습니다. 기본은 SVG입니다. PixiJS는 비교 모드를 선택할 때 불러옵니다.

## 확인 명령

```sh
npm test
npm run lint
npm run build
```

## 기술 문서

- [PRD](docs/PRD.md)
- [개발 계획](docs/demo-mvp-development-plan.md)
- [D01 화면 흐름과 데모 규칙](docs/demo-mvp-design.md)
- [D02 렌더링·입력 스파이크](docs/d02-tech-spike.md)
- [문제 데이터 계약](docs/problem-data-contract.md)
- [자체 문제 PZ01~PZ03](docs/sample-problems.md)
- [Plane 이슈·페이지 링크](docs/plane-demo-mvp-links.md)

실제 iPad/Android 태블릿 검증은 아직 완료되지 않았습니다. 수행 전 Safari/Chrome 호환성을 보장하지 않습니다.
