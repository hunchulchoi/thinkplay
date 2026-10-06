# UX04 토끼 브랜드 파비콘

2026-10-06 · COGDEV-22 · v0.4.1

앱의 민트 토끼 캐릭터를 크림색 둥근 배경에 넣었다. 새 외부 이미지나 라이브러리 없이 기존 SVG 도형으로 만든다.

- `public/favicon.svg`: 128×128 원본, 확대해도 선명한 브라우저 아이콘.
- `public/favicon-32.png`: 32×32 PNG 브라우저 아이콘.
- `public/favicon.ico`: 16×16·32×32 PNG 프레임을 포함하는 기본 파비콘 경로.
- `public/apple-touch-icon.png`: 180×180 iPad/iPhone 홈 화면 아이콘.
- `index.html`: PNG/SVG icon과 Apple touch icon 링크 연결.

검증: 링크와 정적 응답 MIME, SVG/PNG 이미지 디코딩 및 정사각형 크기를 Chrome/WebKit에서 확인했다. 작은 PNG와 180px 그림을 직접 확인하고 lint/production build를 통과했다. 이미지 파일은 빌드 결과의 정적 경로로 복사된다. 단순 디자인/정적 자산 변경이므로 별도 에이전트 리뷰는 생략했다.
