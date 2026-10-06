# COGDEV-29 — 정적 파일과 없는 주소의 HTTP 응답

2026-10-06. 앱은 첫 화면 `/`에서 내부 상태로 화면을 전환하며 별도의 클라이언트 URL 라우터를 사용하지 않는다.

## 변경 사항

- nginx의 모든 없는 경로를 `index.html`로 보내던 fallback을 제거했다. 존재하는 파일과 첫 화면은 그대로 제공하고 없는 페이지·이미지·manifest는 HTTP 404를 반환한다.
- 404 응답은 한국어 안내와 64px 높이의 첫 화면 이동 버튼을 제공한다. 오류 페이지 주소 자체도 404이며 앱 코드를 실행하지 않는다.
- `public/robots.txt`를 추가했다. `User-agent: *`, `Allow: /`를 실제 `text/plain` 파일로 제공한다.
- HTML·아이콘·robots·404는 `Cache-Control: no-cache`, 빌드 산출물 `/assets/`는 기존의 1년 immutable 캐시 정책을 유지한다.
- nginx는 location에서 `add_header`를 선언하면 서버의 같은 설정을 상속하지 않는다. 공통 캐시·보안 헤더를 서버로 옮기고 assets의 보안 헤더를 명시해 `nosniff`와 referrer 정책이 실제 응답에서도 유지되도록 했다.
- Sablier 절전 해제나 배포 설정은 변경하지 않았다.

## 테스트

```bash
npm run build
node --test tests/http-routing.node.mjs
```

Docker가 실행 중이어야 한다. 테스트는 Dockerfile과 같은 `nginx:1.29-alpine` 이미지에 현재 `nginx.conf`와 `dist/`를 읽기 전용으로 연결한다. 임의의 로컬 포트에서 HTTP 응답을 검사한 뒤 테스트용 컨테이너를 삭제한다. 프로덕션 서버를 변경하지 않는다. 필요하면 `THINKPLAY_NGINX_TEST_IMAGE`로 호환 이미지 태그를 지정할 수 있다.

실제 nginx에서 실패하는 테스트를 먼저 실행했다. 수정 전에는 없는 경로가 200 HTML을 반환했고 robots도 HTML이었다. 캐시 location에 선언된 보안 헤더의 상속 누락도 재현했다. 수정 후 10개 테스트가 모두 통과했다.

| 검증 대상 | 결과 |
| --- | --- |
| `/`, `/index.html` | 200, HTML 앱, no-cache |
| SVG·PNG·ICO·Apple 아이콘 | 200, 각 이미지 MIME |
| 빌드 JavaScript | 200, immutable 캐시 |
| 없는 페이지, 중첩 경로, manifest, 이미지, JS | 404, 한국어 안내, no-cache |
| `/robots.txt` | 200, text/plain, 실제 robots 내용 |
| `/404.html` 직접 요청 | 404 |
| 성공·오류 응답의 보안 헤더 | nosniff와 referrer 정책 유지 |

테스트 nginx 버전: 1.29.8. 나중에 URL 라우터를 추가하면 등록한 앱 경로만 명시적으로 지원하고 정적 파일의 404 동작은 유지해야 한다. Vite 개발 서버는 별도의 fallback을 사용하므로 운영 HTTP 상태 검증에 사용하지 않는다.
