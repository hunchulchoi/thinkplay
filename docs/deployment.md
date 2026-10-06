# 배포 — Portainer 스택 (devfor.link)

Vite + React 정적 웹 앱. `Dockerfile`이 `npm run build` → `nginx:alpine`으로 `dist/`를 서빙한다
(첫 화면과 실제 파일 제공, 없는 경로는 HTTP 404. `nginx.conf` 참고).

`compose.yaml`은 devfor.link 공용 인프라(postgres/traefik/sablier, 전부 external 네트워크)에
연결되는 Portainer 스택 형식이다. `env_file` 없이 스택 변수(`${VAR}`)로만 주입한다.

```text
Portainer > Stacks > thinkplay (id 25)
  - Repository: https://forgejo.dgst.me/choihunchul/thinkplay
  - Compose path: compose.yaml
  - Environment variables: 아래 표 참고
```

배포 후 `https://thinkplay.devfor.link`으로 접속.
라우팅: Traefik 라벨 `Host(thinkplay.devfor.link)` + Let's Encrypt + sablier scale-to-zero
(idle 시 stop, 접속 시 자동 wake — 첫 요청은 몇 초 지연).

## 스택 변수 (Portainer > Environment variables)

필수 (`${VAR:?}` — 미설정 시 배포 즉시 실패):

| 변수 | 용도 |
|------|------|
| `DB_PASSWORD` | 공용 postgres의 `thinkplay` 계정 비밀번호 (URL-safe 문자만) |

선택 (기본값 있음):

| 변수 | 기본값 |
|------|--------|
| `DB_USER` / `DB_NAME` | `thinkplay` / `thinkplay` |
| `DB_PORT` | `5432` |
| `TRAEFIK_NETWORK` / `POSTGRES_NETWORK` | `traefik_default` / `postgres_default` |

정적 SPA라 `DB_*`는 현재 nginx에서 사용하지 않는다 — 향후 API 서비스 추가 대비.
로컬 개발의 `.env`(DB_HOST=localhost 등)는 로컬용이며, 스택 변수는 컨테이너
호스트명(`postgres`)을 쓴다.

## CD — 태그 push 시 자동 리빌드

```
git tag vX.Y.Z && git push origin vX.Y.Z
  → Forgejo repo webhook (events=push, branch_filter=refs/tags/*)
  → POST https://portainer.devfor.link/api/stacks/webhooks/<uuid>
  → Portainer stack 25: git pull + build + redeploy
```

- 스택은 `refs/heads/main`을 추적 — 태그는 트리거일 뿐 배포 대상은 main HEAD.
- `AutoUpdate.ForceUpdate=true` + `ForcePullImage=true` — 같은 커밋에 태그만 붙여도 항상 리빌드.
- 커밋만 push하면 배포되지 않는다 — 커밋+태그 순서가 릴리스 표준 절차.
- webhook URL의 uuid는 인증 없는 트리거 엔드포인트 — 외부 노출·커밋 금지.
- 수동 재배포: Portainer UI → Stacks → thinkplay → Pull and redeploy, 또는 webhook URL에 POST (204=수락).
- 주의: Portainer `POST /api/stacks/{id}/git`은 body의 `env`를 통째로 교체한다.
  API로 git 설정 변경 시 기존 `Env`를 GET해 그대로 포함할 것.

## 로컬 검증 (컨테이너 실행 없이)

```bash
DB_PASSWORD=x docker compose config --quiet   # 필수 변수 채운 상태로 렌더링 확인
docker compose --env-file /dev/null config    # 필수 변수 누락 시 에러 확인
```

## 인프라 사전 조건

- 공용 postgres에 `thinkplay` DB·유저 생성 완료(확인됨)
- `conf/traefik/dynamic.yml`에 `sablier-thinkplay` 미들웨어 등록됨(추가 완료)
- `thinkplay.devfor.link` DNS → 이 호스트

## v0.4.2 HTTP 경로 정책

현재 앱은 `/` 안에서 상태로 화면을 전환한다. 별도의 URL 라우터가 없어 미등록 주소를 `index.html`로 돌리지 않는다. 없는 페이지·manifest·이미지·JS는 한국어 안내와 404를 반환하고, `robots.txt`는 실제 text/plain 파일이다. 등록한 `/assets/` 파일은 immutable 캐시, 나머지 응답은 no-cache와 기존 보안 헤더를 유지한다.

운영 설정 재검증: `npm run build && node --test tests/http-routing.node.mjs`. Docker가 필요하며 실제 nginx 테스트 컨테이너를 만들고 종료한다. [자세한 검증](./http-routing-fix.md)
