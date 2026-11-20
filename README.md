# 커밋 마을 (Commit Village)

> 가칭. 내 git 커밋이 소문이 되어 퍼지는 3D 코지 섬마을.

커밋하면 주민들이 집을 짓고, 커밋 메시지를 읽고 수다를 떤다. 레포 하나가 섬 하나다.

- 기획서: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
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

Node.js 22 이상에서 다음 명령을 실행한다. 저장소를 등록한 뒤 `npm run cv -- sync`와 `npm run dev`를 차례로 실행하면 내 커밋을 볼 수 있다.

```bash
npm install
npm run dev
npm run cv -- add ../code-drive
npm run check
```

개발 서버와 로컬 preview에서 `#play`는 요약을 닫고, `#talk=momo`는 모모의 대화를 열며, `#night`는 밤 테마를 표시한다.
