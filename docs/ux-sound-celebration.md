# UX03 터치 효과음과 자동 완성 축하

2026-10-06 · COGDEV-21 · M04 문제 진행·아동 UX · v0.4.0

## 동작

조각 선택, 배치, 회전, 트레이 회수, 초기화, 재시도에 짧고 부드러운 효과음을 낸다. 모든 조각의 길이 규칙에 맞게 이어지는 배치나 회전이 확정되면 완성 확인을 누르지 않아도 정답 상태가 되고 색종이 폭죽과 네 음의 축하 멜로디가 나온다. 마지막 동작의 배치/회전음은 생략해 축하음과 겹치지 않는다. 다음 문제는 사용자가 직접 누른다.

미완성·오답 배치에서는 자동 실패 안내를 띄우지 않는다. 완성 확인을 누르면 수정할 부분을 알려주고 배치를 보존한다. 정답 후에도 조각 이동·회수와 다시 하기가 가능하다. 완성 경로를 깨뜨리면 일반 조작 상태로 돌아간다. reduced-motion 환경에서는 폭죽을 숨기고 정답 메시지를 제공한다.

상단 스피커 버튼은 소리를 켜고 끈다. 음소거는 현재 재생도 즉시 중단하며 localStorage에 저장되어 새로고침 후 유지된다. 저장소가 막혀도 현재 실행의 설정과 퍼즐 동작은 유지된다.

## iPad 웹 오디오 처리

외부 음원 없이 Web Audio의 사인파와 짧은 gain envelope로 자체 효과음을 생성한다. 첫 사용자 입력 이전에는 AudioContext를 생성하지 않는다. 시작 버튼·조각/조작 이벤트에서 컨텍스트를 만들고, 정지 또는 Safari interrupted 상태라면 같은 사용자 이벤트 안에서 resume를 호출한다. 별도 오디오 파일 다운로드나 마이크 권한은 필요 없다.

사용자 제스처 안에서 컨텍스트를 생성/재개하는 방식은 [MDN Web Audio 모범 사례](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)에 따른다. Safari interrupted 상태는 [AudioContext 상태 문서](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state)를 참고했다.

백그라운드/페이지 숨김 때 진행 중인 소리를 중단하고 컨텍스트를 suspend한다. 화면 복귀 자체로 재생하지 않고 다음 사용자 입력에서 재개한다. 오래된 resume의 늦은 완료/실패가 새 효과음을 재생하거나 중단하지 않도록 요청 세대를 확인한다. 연속 터치 시 이전 음을 정리하고 최신 효과음만 재생하며, 끝난 oscillator/gain은 disconnect한다. 오디오 실패는 게임 입력/판정을 중단하지 않는다.

## 검증

- 67개 단위 테스트(12파일) 통과: 기존 규칙/입력과 자동 완성, lazy context, suspended/interrupted 재개, 음소거, 늦은 resume 완료/거절, 백그라운드, 저장소 제한, 오디오 실패·정리.
- Google Chrome 18개 E2E, Playwright WebKit 26.6 18개 E2E 통과. 기존 3문제·드래그·탭·키보드·취소·resize·5조각 레이아웃 및 자동 축하/수동 힌트/reduced-motion 검증.
- 두 엔진의 터치 모드에서 실제 AudioContext를 사용하고 analyser의 비영 신호를 확인했다. 초기 컨텍스트 0개, 첫 터치 후 출력, 자동 정답의 축하음 4개 예약, 음소거 새로고침/켜기, pagehide suspend/다음 터치 resume를 검증했다.
- 리뷰에서 이전 resume의 늦은 실패가 최신 성공음을 끊는 경합을 재현해 실패 테스트를 추가하고 수정했다. 수정 뒤 두 엔진의 사운드 E2E를 재확인했다.
- lint/production build 통과. WebKit 화면 캡처를 확인했다.
- macOS WebKit 자동화는 실제 iPad Safari 검증이 아니다. iPad 모델·iPadOS·Safari 버전, 실제 스피커 출력/볼륨/무음 모드/앱 전환 결과는 D15에서 확인할 항목으로 남겨 두었다.

## 화면

![태블릿 자동 정답과 폭죽](assets/ux03-tablet-celebration.png)

![휴대폰 자동 정답과 폭죽](assets/ux03-phone-celebration.png)
