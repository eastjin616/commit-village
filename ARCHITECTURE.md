# 아키텍처

## 한눈에 보기

```text
                         IPC (contextBridge)
렌더러 src/  ↔  electron/preload.ts  ↔  electron/main.ts
     ↑                                      ↕
     │                                  core/  ↔  git
     │                                      ↕
     └── village-events.json  ←  cli/  ↔  core/
```

데스크톱은 메인이 core를 통해 Git을 읽고 IPC로 전달한다. 웹은 CLI가 생성한 JSON을 가져온다. core는 공유 이벤트 타입을 `src/shared/events.ts`에서 가져온다.

웹 데모는 `npm run build:pages`로 `/commit-village/` 기반 빌드 후 `scripts/demo-events.ts`가 가상 커밋을 공유 이벤트 변환기로 JSON에 기록한다. `VITE_WEB_DEMO=1`은 데모 표시와 설치 안내를 켠다. `.github/workflows/pages.yml`이 main 푸시, 수동 실행, 매주 월요일에 빌드해 GitHub Pages에 배포한다. 모델은 Vite `BASE_URL`을 사용한다.

데스크톱 배포는 `.github/workflows/release.yml`이 맡는다. `v*` 태그 푸시 시 macOS 15(Apple Silicon) 러너에서 태그와 `package.json` 버전 일치를 확인하고 `npm run check`, `npm run dist`(애드혹 서명, `build.publish: null`로 electron-builder 자체 업로드는 끔)를 실행한 뒤 DMG와 `SHA256SUMS.txt`를 `gh release create`로 올린다. 릴리스 본문은 `.github/release-notes.md`다.

## 폴더와 주요 파일

| 경로 | 역할 |
| --- | --- |
| `src/main.ts` | 장면과 게임 시스템 연결, 입력·렌더 루프, IPC 갱신 처리 |
| `src/audio/` | Web Audio 엔진·합성 레시피·시간대 앰비언트·축제 음악 |
| `src/world/` | `island.ts` 섬, `bend.ts` 셰이더, `timeOfDay.ts` 테마·보간, `sun.ts` 대표 시간대 좌표와 태양 계산 |
| `src/game/` | 이벤트 로딩, 이동·캐릭터, 소문·대사·자원·요약, 진행 저장 |
| `src/game/avatar.ts` | 사람 외형 선택지, 검증·순환·랜덤 선택 |
| `src/ui/avatar-creator.ts` | 외형 편집과 별도 WebGL 미리보기, 종료 시 자원 정리 |
| `src/game/bedtime.ts` | 주민 귀가·기상 상태와 지연, 장애물을 피하는 집·광장 경로 계산 |
| `src/game/bridges/`, `src/world/bridges.ts` | 섬 쌍 날짜 장부·전역 대칭 자리 배정·소문 및 다리 모델 |
| `src/game/festival/`, `src/world/festival.ts` | 섬별 머지 장부·축제 시간 계산과 광장 연출 |
| `src/game/construction/` | 섬별 장부, 해금·건설 진행, 배치·회수와 저장 복원 |
| `src/world/decorations.ts`, `src/ui/construction.ts` | 장식 모델과 건설 패널 |
| `src/world/thumbnails.ts` | 모델 로딩 후 완성 모델을 별도 WebGL 렌더러로 미리보기를 만들고 보이는 본체 메시의 투영 크기로 프레이밍 계산 |
| `src/ui/island-picker.ts` | 섬 목록과 키보드 선택, 최근 30일 커밋 수 |
| `src/game/sea-map.ts`, `src/ui/sea-map.ts` | 섬 요약·배치·방향 선택과 독립 Three.js 지도, 자원 해제 |
| `src/ui/` | HUD·이름표·대화·요약·온보딩과 `style.css` |
| `src/shared/` | `events.ts` 데이터 계약, `desktop.ts` preload API 타입 |
| `core/` | `git.ts` Git 실행·동기화, `events.ts` 파싱·분류, `config.ts` 설정 |
| `electron/` | `main.ts` 창·트레이·IPC·감시, `preload.ts` 브리지, `helpers.ts` 검증·탐색 |
| `cli/` | `index.ts` add/list/remove/sync 명령 및 이벤트 JSON 출력 |
| `scripts/check-desktop-package.mjs` | 패키지에 개인 이벤트 JSON이 포함되지 않았는지 검사 |
| `design/`, `docs/`, `prototype/` | 시안, 기획 문서, 참고용 첫 프로토타입 |

시작 시 온보딩과 캐릭터 만들기 뒤 섬이 둘 이상이면 현재 섬이 선택된 지도를 열고, 방문할 섬의 리캡을 보여준다. G 또는 지도 버튼으로 다시 열며 기존 섬 전환 함수를 사용한다. 지도는 저장된 섬별 건설·전역 다리·소문 상태를 읽고 닫을 때 렌더러와 장면 자원을 해제한다. 해시 데모는 자동 지도를 건너뛰되 `#sea-map`은 자체 여섯 섬을 표시한다.

자동 하늘은 PC 시간대의 대표 도시 좌표를 사용하며, 미등록 시간대는 UTC 오프셋에서 경도를 추정한다. 위치 권한과 네트워크는 사용하지 않는다. 30초마다 및 창 복귀 시 갱신하고 테마는 1.5초 보간한다. 극야·백야에는 계절에 따른 밤·낮을 사용한다. `src/game/owl.ts`는 현재 섬의 최근 7일 커밋과 하늘을 판정한다. `src/world/owl.ts`의 그루터기 자리는 부엉이 출현 여부와 관계없이 이동 충돌과 장식 배치 금지 영역이다. 기존에 겹쳐 저장된 장식은 종류·방향·비용을 유지하고 가장 가까운 배치 가능 격자로 옮긴다.

플레이어와 주민의 이동은 섬 장애물(그루터기와 우물 포함), 다리, 돌길을 제외한 장식으로 구성한 공통 충돌 목록을 사용한다. `movement.ts`가 원형 캐릭터 분리와 배회 목표 검증을 담당한다.

주민 일정은 저장하지 않고 `timeOfDay.ts`의 밤 판정과 축제 상태에서 초기화·전환한다. `main.ts`가 문 앞 이동과 숨김, 창문 패널·점광의 0.5초 페이드를 적용한다. `bedtime.ts`의 문 응답 상태와 단계 전이가 노크·대화·귀가를 제어하며 새벽과 축제가 우선한다. 문 대화도 기존 읽음 저장 경로를 사용한다. 모델 로딩이 끝나면 KayKit 또는 폴백 창 위치를 선택한다.

아바타는 `commit-village-avatar` localStorage에 저장하고 읽을 때 각 선택지를 검증한다. 데모 해시에서는 저장하지 않는다. `characters.ts`의 사람 모델은 애니메이션 객체를 유지하고 외형 메시만 교체한다.

## 데이터 흐름

1. `core/git.ts`가 `git log`의 제목·날짜·부모·numstat을 읽는다. 기본은 각 저장소의 `git user.email`과 일치하는 작성자만 대상이다. 데스크톱은 최근 30일을 동기화한다.
2. `core/events.ts`가 빌드 산출물·락파일 등 일부 numstat을 제외하고 커밋을 파싱한다. 접두사와 메시지·경로로 `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `other`를 분류하고 태그·키워드와 집계를 만든다. 메시지는 마스킹 후 120자로 제한한다.
3. 결과는 `VillageEvents { version: 1, generatedAt, islands }`다. 각 섬은 이름, 커밋 수, 유형별 수, 연속 일수, 유휴 일수, `events`를 갖는다. 이벤트 필드는 `id`, `at`, `type`, `tags`, `message`, `keyword`, `added`, `deleted`, `files`다.
4. 데스크톱은 `events:get`, 웹은 `./village-events.json`으로 읽는다. 웹 JSON이 없거나 유효하지 않으면 예시 데이터를 사용한다. 웹 로더는 구조·날짜·숫자·유형을 검증한다.
5. `rumors.ts`는 지난 날짜에 따라 주민에게 소문을 배분하고, `dialogue.ts`는 성격·이벤트로 대사를 만든다. `resources.ts`는 fix를 돌, docs를 책, 나머지를 목재로 집계한다. `recap.ts`는 마지막 방문 이후 이벤트를 고르고 UI 모듈이 표시한다.

## 실시간 갱신과 IPC

메인은 등록 저장소의 `git rev-parse --absolute-git-dir` 아래 `.`, `refs/heads`, `logs`를 `fs.watch`로 감시한다. 없는 경로의 감시 실패는 무시한다. 저장소 경로별 1500ms 디바운스 후 해당 섬을 다시 읽고 `events:updated`를 보낸다. 렌더러는 현재 섬 데이터·자원·소문·벌레를 갱신하고 토스트를 표시한다. 창이 숨겨졌거나 포커스가 없고 알림이 활성화된 경우 새 이벤트에 대한 시스템 알림도 표시한다.

렌더러는 가시성과 포커스로 환경음·축제 음악의 배경 게인을 조절하며 효과음은 마스터에 직접 연결한다. Electron 메인은 창이 최소화되거나 숨겨지면 `webContents.setAudioMuted`로 전체 출력을 차단하고 복원·표시 시 창 상태에 따라 해제한다.

모든 invoke 핸들러는 요청자가 해당 창의 `webContents`와 메인 프레임인지 확인한다.

| IPC | preload API | 입력과 처리 |
| --- | --- | --- |
| `events:get` | `getEvents()` | 현재 이벤트 반환 |
| `onboarding:folder` | `getOnboardingFolder()` | `CV_ONBOARDING_SCAN`을 경로 검증 후 반환하거나 null |
| `repos:get` | `getRepos()` | 등록 항목 반환 |
| `repos:scan` | `scanFolder(path)` | 절대 경로, 최대 4096자, NUL 금지; 폴더를 최대 깊이 2까지 탐색, 숨김 폴더와 `node_modules` 제외 |
| `repos:pick` | `pickFolder()` | 디렉터리 선택 대화창, 취소 시 null |
| `repos:set` | `setRepos(paths)` | 최대 100개 배열 및 각 경로 검증; Git 최상위 경로와 일치해야 하며 경로·basename 중복 금지. 동기화 성공 후 저장 및 감시 재설정 |
| `events:updated` | `onEventsUpdated(callback)` | 메인→렌더러 이벤트; 구독 해제 함수를 반환 |

## 저장

- `CV_HOME` 또는 기본 `~/.commit-village`의 `config.json`: `{ entries: [{ name, path }], notifications: boolean }`. 파일이 없으면 빈 목록과 알림 `true`; 이전 배열 형식도 읽는다. 생성 시 모드 `0o600`을 지정한다. CLI와 데스크톱이 공유한다.
- `localStorage`의 `commit-village-progress`: `{ readRumors: string[], caughtBugs: string[], bonusStone: number, lastVisitAt: string | null }`. 소문 키는 `섬이름:주민이름:이벤트ID`, 벌레 키는 `섬이름:이벤트ID`다. 유효하지 않은 데이터는 기본값으로 대체한다.
- `commit-village-construction:<섬 이름>`: 받은 이벤트 목록(ID로 중복 제거), 지출, 랜드마크 상태, 장식 위치·방향과 완성 소문. 기존 데이터에 장부가 없으면 현재 동기화 이벤트로 초기화한다. 벌레 보너스는 기존 `caughtBugs`의 섬별 키 개수로 계산한다.
- `commit-village-festival:<섬 이름>`: 이미 본 머지 ID, 마지막 축제 시각, 축제 횟수. 기존 저장에 장부가 없으면 현재 머지를 본 것으로 초기화한다. 축제 진행 상태는 메모리에만 둔다.
- `cv-bridges`: 버전 1 전역 쌍 장부. 키는 정렬된 두 섬 이름을 담은 JSON 배열 문자열이며 날짜 목록, 소문 생성 여부와 완료 시각을 저장한다. 손상되면 빈 장부를 사용한다. 등록 해제된 쌍도 보존한다. 활성 섬 쌍은 날짜 수 내림차순과 쌍 키 오름차순으로 정렬해 양쪽에 자리가 있을 때만 배정하며 각 섬의 채택 순서가 자리 번호다.
- `commit-village-time-mode`: `auto`, `day`, `sunset`, `night` 중 선택한 하늘 모드. 기본은 `auto`이며 데모 해시에서는 저장하지 않는다.
- `commit-village-sound`: 음소거와 마스터 볼륨 (`muted`, `volume`); 저장 실패 시 기본값을 사용한다.
- `commit-village-empty-hint-seen`: 빈 섬 안내 카드를 닫았는지 저장한다. `#empty-island`에서는 저장하지 않는다.
- `commit-village-hint-collapsed`: 화면 아래 조작 안내를 접었는지(`1`) 저장한다.
- `commit-village-zoom`: 카메라 거리 배율(0.6–1.8). 기본값은 1이며 데모 해시에서는 저장하지 않는다.
- `cv-selected-island`: 선택한 섬 이름 문자열. 여러 섬일 때 선택을 저장한다.

## 보안과 패키징

Electron 창은 `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`를 사용한다. 새 창과 탐색은 차단한다. [index.html](index.html)의 CSP는 기본·스크립트 출처를 self로 제한하고 Google Fonts 및 로컬 개발용 WebSocket 등 명시된 예외를 둔다. Git은 셸 문자열이 아닌 `execFile` 인자로 실행한다. 표시 텍스트는 추가 마스킹하고 `textContent`로 넣는다.

`electron-vite`가 main·CJS preload·renderer를 빌드한다. `npm run dist`는 electron-builder로 macOS arm64 DMG를 만들고 ASAR 검사 스크립트를 실행한다. 패키지의 `files`는 `out/**/*`, `assets/**/*`, `package.json`이며 `out/renderer/village-events.json`을 제외한다. 검사 스크립트는 ASAR 목록에 `village-events.json`이 있으면 실패한다. macOS 설정은 `identity: "-"`다.

## 개발 환경변수와 해시

| 항목 | 동작 |
| --- | --- |
| `CV_HOME` | 설정 디렉터리 재지정 |
| `CV_ONBOARDING_SCAN` | 온보딩에서 자동으로 탐색할 절대 경로 |
| `CV_HASH` | 데스크톱 렌더러에 전달할 해시 |
| `CV_SCREENSHOT` | 지정 경로에 창 PNG 캡처 후 앱 종료 |
| `CV_SCREENSHOT_DELAY` | 캡처 지연 밀리초; 숫자가 아니거나 0이면 3000 |
| `ELECTRON_RENDERER_URL` | 설정되면 해당 개발 서버 URL 로드, 아니면 빌드된 HTML 로드 |
| `import.meta.env.DEV` | 렌더러에서 디버그 해시 허용 여부에 사용되는 Vite 값 |
| `#play` | 요약을 건너뜀 |
| `#talk=momo` | 요약을 건너뛰고 모모 대화 열기 |
| `#zoom=1.6` | 저장하지 않고 카메라 거리 배율을 1.6으로 고정 |
| `#night` | 저장하지 않고 밤 테마로 고정 |
| `#knock-demo` | 저장하지 않고 밤에 모모 집 앞에서 노크 연출 시작 |
| `#night-homes` | 저장하지 않고 밤, 주민 전원 집 안과 창문 불빛 표시 |
| `#night-homes=walk` | 저장하지 않고 밤에 주민들이 귀가하는 장면 표시 |
| `#sky=HH:MM` | 저장하지 않고 해당 로컬 시각의 자동 하늘을 고정 |
| `#owl-demo` | 저장하지 않고 밤과 부엉이를 표시 |
| `#build` | 요약을 건너뛰고 건설 패널 열기 |
| `#build-decor` | 요약을 건너뛰고 건설 패널 장식 탭 열기 |
| `#build-demo` | 저장하지 않는 장식·공사·완성 데모와 건설 패널 |
| `#festival-demo` | 저장하지 않는 완성 광장과 진행 중 축제 |
| `#sea-map` | 저장하지 않는 여섯 섬과 완성 다리 두 쌍을 지도에 표시 |
| `#picker-demo` | 저장하지 않는 가상 섬 네 개와 열린 섬 선택기 |
| `#empty-island` | 최근 커밋이 없는 섬과 공방 예정지 안내 데모 (저장하지 않음) |
| `#bridge-demo` | 저장하지 않는 완성 다리와 2/3 공사 다리 데모 |
| `#build-place=bench` | 저장하지 않는 데모에서 벤치 배치 모드와 가능한 고스트 표시 |

`#sea-map`을 제외한 해시는 데스크톱, Vite 개발 모드 또는 호스트가 `localhost`, `127.0.0.1`, `[::1]`일 때만 읽는다. 위 세 문자열을 정확히 비교한다. 임의의 `#talk=` 값이나 해시 조합은 처리하지 않는다.

## 테스트와 검증

Vitest 테스트는 소스 가까이에 있다. `cli/events.test.ts`와 `cli/integration.test.ts`는 이벤트 변환과 실제 Git/CLI 흐름, `electron/core.test.ts`와 `electron/desktop.test.ts`는 탐색·경로 검증·디바운스 및 데스크톱 동작을 다룬다. `src/game/*.test.ts`는 이동, 이벤트 로더, 소문·대사·자원·저장·요약·시간 로직, `src/ui/*.test.ts`는 온보딩·표시 포맷, `src/world/timeOfDay.test.ts`는 시간대 전환을 다룬다.

`npm run check`는 lint, typecheck, Vitest, 웹·CLI 빌드, 데스크톱 빌드를 순서대로 실행한다. DMG 생성과 ASAR 검사는 별도 `npm run dist`에 속한다.

## 환경 모델

`public/models/kaykit/`의 glTF와 버퍼·텍스처는 Vite가 웹과 Electron 렌더러 출력에 복사한다. `src/world/models.ts`가 시작 시 병렬로 로드하고 툰 재질·굴곡·외곽선을 적용해 지오메트리와 재질을 공유하는 복제본으로 교체한다. 각 로드가 실패하면 기존 도형을 유지한다. `?models=off`는 모델 로드를 끈다. ASAR 검사 스크립트는 모든 모델 의존 파일의 패키지 포함 여부를 확인한다.

## 앱 버전과 빌드 날짜

Electron 메인 번들에 빌드 시점의 서울 날짜를 주입한다. 앱 버전은 패키지 버전에서 읽고, 앱 정보와 트레이 메뉴에 버전과 빌드 날짜를 표시한다.
