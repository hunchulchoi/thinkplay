# 문제 JSON·세션·판정 인터페이스 계약

작성일: 2026-10-06 · Plane: COGDEV-3 · 타입 원본: `src/domain/problem.ts`

## 데이터 경계
문제 데이터는 렌더러와 독립된 JSON이다. 좌표는 0부터 시작한다. 보드는 5×5이며 조각 셀 좌표는 조각 안에서 정규화한 상대 좌표다. 포트는 N/E/S/W 네 방향이다. `instanceId`는 한 문제 안에서 조각 인스턴스를 식별하고 `shapeId`는 모양 재사용을 식별한다.

```json
{
  "schemaVersion": 1,
  "id": "PZ01",
  "title": "길을 이어요",
  "difficulty": "easy",
  "boardSize": 5,
  "instruction": "조각을 움직여 시작에서 끝까지 길을 연결해 보세요.",
  "ruleType": "connection-path-v1",
  "pieces": [
    {
      "instanceId": "piece-a",
      "shapeId": "straight-5",
      "color": "#F5A65B",
      "cells": [
        { "row": 0, "col": 0, "ports": ["E", "W"] },
        { "row": 0, "col": 1, "ports": ["E", "W"] },
        { "row": 0, "col": 2, "ports": ["E", "W"] },
        { "row": 0, "col": 3, "ports": ["E", "W"] },
        { "row": 0, "col": 4, "ports": ["E", "W"] }
      ],
      "allowedRotations": [0, 90, 180, 270],
      "initialRotation": 0
    }
  ],
  "start": { "row": 2, "col": 0, "port": "W" },
  "end": { "row": 2, "col": 4, "port": "E" },
  "checkpoints": [],
  "referenceSolutions": [
    [
      { "instanceId": "piece-a", "row": 2, "col": 0, "rotation": 0 }
    ]
  ]
}
```

위 JSON은 **필드 형식을 설명하는 축약 예시**다. 문제 조각이 하나뿐이고 2셀 조각이 5×5 끝점 사이를 잇지 못하므로 실제 검증 가능한 샘플 문제로 취급하지 않는다. 실제 예제는 D10에서 해답 판정까지 검증한다.

## 판정 API 계약
- `validatePlacement(problem, candidate, current)`는 현재 조각을 제외한 충돌·경계 검사 뒤 정규화된 확정 좌표 또는 구조화된 거부 사유를 반환한다. 트레이 상태 조각은 `current`에 없다.
- `evaluateSolution(problem, placements)`는 항상 같은 입력에 같은 결과를 반환한다. 결과는 `incomplete`, `incorrect`, `correct` 중 하나다. 기존 해답 좌표 목록과 비교해서 맞추지 않는다.
- `referenceSolutions`는 검수/회귀 테스트용이다. 런타임 정답 판정의 allow-list가 아니다.
- SVG와 PixiJS는 동일한 `ProblemDefinition`, `Placement`, `PuzzleRuleEngine` 계약을 사용한다.

## 세션 계약
`PuzzleSession`은 화면, 선택 문제, 배치표, 선택 조각, 직전 판정 상태만 가진다. 포인터 ID와 드래그 snapshot은 입력 세션에서 별도로 관리하며 문제 콘텐츠에 저장하지 않는다. 다시 하기/문제 바꾸기는 `createPuzzleSession(problemId)` 상태로 되돌린다. 새로고침 후 복구, 계정/서버 동기화는 이번 데모 범위가 아니다.

TypeScript 계약은 `src/domain/problem.ts`, JSON runtime 검증은 `src/domain/problemSchema.ts`, 콘텐츠 로딩 오류 분류는 `src/domain/loadProblem.ts`에 있다. 참조 해답은 `evaluateSolution`으로 검증하며 실제 샘플 문제는 D10에서 구성한다. 로더의 구조화 오류를 문제 목록 화면으로 복귀시키는 연결은 D11의 화면 통합에서 사용한다.
