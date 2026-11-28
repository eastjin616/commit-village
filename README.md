# 커밋 마을 (Commit Village)

> 가칭. 내 git 커밋이 소문이 되어 퍼지는 3D 코지 섬마을.

커밋하면 주민들이 집을 짓고, 커밋 메시지를 읽고 수다를 떤다. 레포 하나가 섬 하나다.

▶ [브라우저에서 해보기](https://eastjin616.github.io/commit-village/) — 설치 없이 가상 데이터로 마을을 체험할 수 있다.

![머지 커밋으로 광장에서 축제가 열린 커밋 마을](docs/images/village-festival.jpg)

| 같은 날 커밋한 섬끼리 이어지는 다리                 | 밤의 마을: 창문 불빛·굴뚝 연기·텐트 랜턴   |
| --------------------------------------------------- | ------------------------------------------ |
| ![다리](docs/images/village-bridge.jpg)             | ![밤](docs/images/village-night.jpg)       |
| **캐릭터 만들기·옷장**                              | **주민 모모·단추·느루**                    |
| ![캐릭터 만들기](docs/images/character-creator.jpg) | ![주민](docs/images/village-residents.jpg) |

- 기획서: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
- 디자인 구현 안내: [DESIGN.md](DESIGN.md)
- 아키텍처: [ARCHITECTURE.md](ARCHITECTURE.md)
- 디자인 시안: [design/](design/)
- 첫 3D 프로토타입: [prototype/index.html](prototype/index.html)
- 변경 이력: [CHANGELOG.md](CHANGELOG.md)
- 작업 규칙: [AGENTS.md](AGENTS.md)

## 상태

MVP 동작 중 (macOS 데스크톱 앱). 개인용으로 먼저 쓰고, 재미있으면 공개한다.

### 지금 되는 것

- 레포마다 섬 하나. 앱이 git 기록을 직접 읽고, 새 커밋을 실시간으로 반영
- 주민 3명(모모·단추·느루)이 커밋을 소문으로 퍼뜨리고 성격별로 말함. 벌레 잡기, 지난 방문 이후 요약
- 사람 캐릭터: 처음 실행할 때 피부톤·얼굴·헤어·옷·신발·소품을 골라 내 캐릭터를 만들고, 옷장(C)에서 언제든 변경
- 건설: 커밋으로 모은 목재·돌·책으로 랜드마크 4종(공방·도서관·등대·광장)과 장식 6종
- 다리: 두 레포에 같은 날 3일 커밋하면 섬이 이어지고 건너갈 수 있음
- 머지 축제: 광장이 있는 섬에 머지가 들어오면 60초 축제
- 실시간 낮밤과 부엉이: PC 시간에 따라 하늘이 바뀌고 최근 새벽 커밋이 있으면 부엉이가 찾아옴
- 밤의 집: 주민이 귀가하면 창문에 불이 켜지고, 문을 두드려 소문을 들을 수 있음
- 사운드: 합성한 배경음·효과음·축제 음악 (M으로 음소거)
- 메뉴바 상주, 새 소문 알림, 로그인 시 자동 실행

## 스펙

| 영역       | 선택                                  | 메모                                         |
| ---------- | ------------------------------------- | -------------------------------------------- |
| 언어       | TypeScript (strict)                   | 게임과 CLI를 한 언어로                       |
| 데스크톱   | Electron + electron-vite              | macOS dmg (electron-builder), 메뉴바·알림    |
| 3D         | Three.js 0.160                        | 툰 셰이딩, 잉크 외곽선, 굴러가는 세계 셰이더 |
| 사운드     | Web Audio API                         | 음원 파일 없이 합성                          |
| 빌드       | Vite                                  |                                              |
| 테스트     | Vitest                                | 순수 로직(이벤트 변환, 소문, 시간대) 위주    |
| 린트·포맷  | ESLint + Prettier                     |                                              |
| CLI (`cv`) | Node 22 + `git log` 직접 실행         | git 라이브러리 의존성 없음                   |
| CI         | GitHub Actions                        | PR마다 `npm run check`                       |
| 배포       | GitHub Releases (앱), Pages (웹 데모) | 공개할 때                                    |
| 서버 · DB  | 없음 (local-first)                    | 온라인 기능을 넣을 때 다시 결정              |

### 데이터 흐름

```
내 레포들 ──(Electron 메인: git log + .git 감시)──▶ 이벤트 ──IPC──▶ 게임 화면
                                                                  │
                                                  게임 진행 상태 ──▶ localStorage
```

- **커밋 데이터**: 데스크톱 앱 메인 프로세스가 `git log`를 직접 읽고 `.git`을 감시해 새 커밋을 바로 보낸다. `cv` CLI는 같은 코어를 쓰는 개발·디버깅용(웹 빌드용 `village-events.json` 생성).
- **게임 상태** (자원 장부, 건물·장식, 다리·축제 장부, 읽은 소문, 소리 설정): `localStorage` JSON. 커지면 IndexedDB로 옮긴다.
- 자세한 구조는 [ARCHITECTURE.md](ARCHITECTURE.md).

## 개발 시작

Node.js 22 이상에서 설치한 뒤 데스크톱 앱을 실행한다. 처음 실행하면 폴더를 선택하고 저장소를 등록할 수 있다. 앱이 Git 기록을 직접 읽고 변경을 자동 반영한다.

```bash
npm install
npm run desktop
npm run check
```

`npm run desktop:build`는 설치 파일 없이 데스크톱 번들을 만든다. 웹 개발 서버는 `npm run dev`, CLI는 `npm run cv -- add <경로>` 및 `npm run cv -- sync`로 사용할 수 있다. 설정은 CLI와 공유하며 `CV_HOME`으로 위치를 바꿀 수 있다.

개발 서버와 로컬 preview(데스크톱은 `CV_HASH`)에서 `#play`, `#talk=momo`, `#night`, `#night-homes`, `#night-homes=walk`, `#avatar-creator`, `#humans`, `#sky=06:20`, `#owl-demo`, `#build`, `#build-decor`, `#build-demo`, `#build-place=bench`, `#bridge-demo`, `#festival-demo`, `#picker-demo`, `#sea-map`, `#empty-island`, `#zoom=1.6` 같은 검증용 해시를 쓸 수 있다. 목록은 [ARCHITECTURE.md](ARCHITECTURE.md).

## 조작법

WASD 또는 방향키로 걷고, 스페이스로 점프하며, E 또는 탭으로 상호작용한다. 대화는 E·엔터·스페이스·탭으로 넘긴다. B는 건설, C는 옷장, G는 바다 지도, T는 자동 → 낮 고정 → 노을 고정 → 밤 고정 순환, H는 조작 안내 접기·펼치기, M은 소리 켜기·끄기다. 핀치 또는 휠로 확대·축소하고, `=`/`+`로 확대, `-`로 축소, `0`으로 기본 배율로 돌아간다. 섬이 둘 이상이면 시작할 때 바다 지도에서 섬을 고를 수 있고, 숫자키로도 섬을 이동한다. 지도에서는 방향키로 고르고 Enter로 방문하며 Esc로 닫는다. 한글 입력 상태에서도 게임 단축키를 사용할 수 있다.

## 설치

**받아서 쓰기 (Apple Silicon Mac):** [Releases](https://github.com/eastjin616/commit-village/releases/latest)에서 `commit-village-…-arm64.dmg`를 받아 열고, 커밋 마을을 응용 프로그램 폴더로 옮긴다. 애플 개발자 인증서로 서명·공증하지 않은 앱이라 첫 실행에는 앱을 우클릭하고 **열기**를 선택한다. 그래도 막히면 **시스템 설정 → 개인정보 보호 및 보안**의 **그래도 열기**를 누른다.

**직접 빌드:** Apple Silicon Mac에서 `npm run dist`를 실행하면 `dist/`에 DMG가 생성된다. 검사가 끝나면 중간 산출물 `dist/mac-arm64/`는 지운다(Spotlight에 앱이 두 개로 보이지 않게).

**새 버전 배포:** `package.json`의 `version`을 올려 머지한 뒤 같은 버전의 태그(예: `v0.1.0`)를 푸시하면 Release 워크플로가 DMG와 체크섬을 Releases에 올린다.

창을 닫아도 메뉴바에 앱이 남는다. 메뉴바에서 마을을 다시 열거나 동기화, 새 소문 알림, 로그인 시 자동 실행을 설정하고 종료할 수 있다.

## 크레딧

환경 모델: [KayKit Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0), KayKit by Kay Lousberg, CC0.

## 라이선스

코드는 [MIT](LICENSE). 환경 모델은 위 크레딧의 CC0 라이선스를 따른다.

## 버전 확인

macOS 메뉴의 커밋 마을 정보 또는 트레이 메뉴에서 앱 버전과 빌드 날짜를 확인할 수 있다.
