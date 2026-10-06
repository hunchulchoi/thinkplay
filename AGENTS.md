위시켓 공고 기반 프로젝트. 모든 작업은 아래 프로세스를 따른다.

## 1. TDD 필수

- 실패하는 테스트 먼저 작성 → 구현 → 리팩토링 (Red-Green-Refactor)
- 새 기능, 버그픽스 모두 테스트부터. 테스트 없는 구현 코드 커밋 금지
- 테스트 통과 확인 후에만 다음 단계 진행

## 2. 커밋 규칙

- 체크포인트(논리적 작업 단위)마다 커밋
- 커밋 시점: 테스트 통과 + 해당 단위 기능 동작 확인 후
- Conventional Commits 형식 사용 (`feat:`, `fix:`, `test:`, `docs:`, `refactor:` 등)

## 3. 문서화 — 작업 완료 시마다 아래 3곳 모두 업데이트

### docs/

- `docs/` 디렉토리에 작업 내용 문서화 (변경 사항, 설계 결정, API 명세 등)

### Plane 페이지

```bash
plane pages list -p $PLANE_PROJECT                        # 기존 페이지 확인
plane pages create -p $PLANE_PROJECT --name "제목" --file docs/FILE.md
plane pages update -p $PLANE_PROJECT PAGE_ID --file docs/FILE.md
```

### Plane 작업내용 (이슈)

```bash
plane comments add -p $PLANE_PROJECT -i ISSUE_ID "작업 내용 요약"
plane issues update -p $PLANE_PROJECT ISSUE_ID --state STATE_ID   # 상태 변경
```

- `$PLANE_PROJECT`는 `.env`에 정의됨. state ID는 `plane states -p $PLANE_PROJECT`로 조회

## 4. 검수 — 개발 완료 후 에이전트 리뮤

개발후에 리뷰 필요 여부를 판단해서 다른 에이전트에게 리뷰를 받는다.

간단한 글자변경이나 디자인 변경 간단한 코드 수정은 리뷰받지마

꼭 3개다 받을 필요는 없고 한 두개만 받아

```bash
codex exec "리뷰 요청 프롬프트"
agy -p "리뷰 요청 프롬프트"           # print 모드
devin -p "리뷰 요청"
```

### 검수 체크리스트 (리뷰 프롬프트에 포함할 것)

- **공고 일치 여부 (최우선)**: 위시켓 공고의 요구사항/산출물과 실제 구현이 일치하는지
- 코드 품질, 버그 가능성, 엣지 케이스
- 테스트 커버리지 충분성

## 5.페어 개발

- 병렬 개발이 필요한 곳에는 개발 난이도에 따라서 devin, codex sol 6.1, codex luna과 같이 서브 에이전트로 개발한다.
- 독립적 기능 단위, 병렬 가능 작업은  분담

## 보안

- `.env` 커밋 금지 (gitignore 확인)
- 시크릿/API 키 코드·로그·커밋 메시지에 노출 금지
