# 커밋 마을 (Commit Village)

> 가칭. 내 git 커밋이 소문이 되어 퍼지는 3D 코지 섬마을.

커밋하면 주민들이 집을 짓고, 커밋 메시지를 읽고 수다를 떤다. 레포 하나가 섬 하나다.

- 기획서: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
- 디자인 구현 안내: [DESIGN.md](DESIGN.md)
- 아키텍처: [ARCHITECTURE.md](ARCHITECTURE.md)
- 디자인 시안: [design/](design/)
- 첫 3D 프로토타입: [prototype/index.html](prototype/index.html)
- 변경 이력: [CHANGELOG.md](CHANGELOG.md)
- 작업 규칙: [AGENTS.md](AGENTS.md)

## 상태

개발 시작 단계. 개인용으로 먼저 만들고, 재미있으면 공개한다.

## 스펙

| 영역       | 선택                          | 메모                                         |
| ---------- | ----------------------------- | -------------------------------------------- |
| 언어       | TypeScript (strict)           | 게임과 CLI를 한 언어로                       |
| 3D         | Three.js 0.160                | 툰 셰이딩, 잉크 외곽선, 굴러가는 세계 셰이더 |
| 빌드       | Vite                          |                                              |
| 테스트     | Vitest                        | 순수 로직(이벤트 변환, 소문, 시간대) 위주    |
| 린트·포맷  | ESLint + Prettier             |                                              |
| CLI (`cv`) | Node 22 + `git log` 직접 실행 | git 라이브러리 의존성 없음                   |
| CI         | GitHub Actions                | PR마다 `npm run check`                       |
| 배포       | GitHub Pages                  | 공개할 때                                    |
| 서버 · DB  | 없음 (local-first)            | 온라인 기능을 넣을 때 다시 결정              |

### 데이터 흐름

```
내 레포들 ──(cv sync: git log)──▶ village-events.json ──▶ 게임
                                                         │
                                         게임 진행 상태 ──▶ 브라우저 저장소
```

- **커밋 데이터**: `cv sync`가 `village-events.json`을 만든다. 브라우저는 로컬 git을 못 읽으므로 CLI가 파일로 넘긴다.
- **게임 상태** (자원, 건물, 호감도, 읽은 소문): `localStorage` JSON으로 시작해서 커지면 IndexedDB로 옮긴다. 저장 파일 내보내기·가져오기를 제공한다.

## 개발 시작

Node.js 22 이상에서 설치한 뒤 데스크톱 앱을 실행한다. 처음 실행하면 폴더를 선택하고 저장소를 등록할 수 있다. 앱이 Git 기록을 직접 읽고 변경을 자동 반영한다.

```bash
npm install
npm run desktop
npm run check
```

`npm run desktop:build`는 설치 파일 없이 데스크톱 번들을 만든다. 웹 개발 서버는 `npm run dev`, CLI는 `npm run cv -- add <경로>` 및 `npm run cv -- sync`로 사용할 수 있다. 설정은 CLI와 공유하며 `CV_HOME`으로 위치를 바꿀 수 있다.

개발 서버와 로컬 preview에서 `#play`는 요약을 닫고, `#talk=momo`는 모모의 대화를 열며, `#night`는 밤 테마를 표시한다.

## 조작법

WASD 또는 방향키로 걷고, 스페이스로 점프하며, E 또는 탭으로 상호작용한다. B는 건설, T는 시간 변경, M은 소리 켜기·끄기다.

## 설치 파일

Apple Silicon Mac에서 `npm run dist`를 실행하면 `dist/`에 DMG가 생성된다. DMG를 열어 커밋 마을을 응용 프로그램 폴더로 옮긴다. 서명과 공증이 없으므로 첫 실행에는 앱을 우클릭하고 **열기**를 선택한다.

창을 닫아도 메뉴바에 앱이 남는다. 메뉴바에서 마을을 다시 열거나 동기화, 새 소문 알림, 로그인 시 자동 실행을 설정하고 종료할 수 있다.
