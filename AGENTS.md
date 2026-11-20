# AGENTS.md — 커밋 마을 작업 규칙

이 저장소에서 일하는 AI 에이전트(Codex 등)와 사람 모두 이 규칙을 따른다.

## 프로젝트 한 줄

내 git 커밋이 소문이 되어 퍼지는 3D 코지 섬마을 데스크톱 게임(Electron). 기준 문서는 `docs/GAME_DESIGN.md`.

## 폴더

| 경로 | 내용 | 수정 |
|---|---|---|
| `docs/GAME_DESIGN.md` | 게임 기획서 (진실 공급원) | 기획 변경 시에만 |
| `DESIGN.md` | 화면·캐릭터·3D 스타일 규칙 | 화면을 바꿀 때 |
| `ARCHITECTURE.md` | 구조·데이터 흐름·IPC·저장 | 구조를 바꿀 때 |
| `design/` | 디자인 시안, 캐릭터 시트 | 요청받았을 때만 |
| `prototype/` | 첫 3D 프로토타입 (참고용, 단일 HTML) | 수정 금지 |
| `src/` | 게임 클라이언트 (TypeScript + Three.js) | 개발 대상 |
| `cli/` | `cv` CLI (git log → 이벤트 JSON) | 개발 대상 |
| `electron/` | 데스크톱 앱 메인·프리로드 프로세스 | 개발 대상 |

캐릭터·섬 모델과 셰이더(굴러가는 세계 효과, 툰 셰이딩, 잉크 외곽선)는 `prototype/index.html`의 구현을 기준으로 옮긴다.

## 스택

- TypeScript (strict), Vite, Three.js `0.160.x`
- 테스트: Vitest
- 린트/포맷: ESLint + Prettier
- Node 22 이상

## 명령어

초기 세팅이 끝나면 아래 명령이 모두 동작해야 한다.

```bash
npm run dev        # 개발 서버
npm run build      # 타입 체크 + 프로덕션 빌드
npm test           # Vitest
npm run lint       # ESLint
npm run check      # lint + typecheck + test + build (PR 전에 반드시 통과)
```

## 작업 단위

- **기능(feature) 하나 = 브랜치 하나 = PR 하나.**
- 브랜치 이름: `feat/<짧은-이름>`, `fix/<짧은-이름>`, `chore/<짧은-이름>`
- 커밋 메시지: Conventional Commits, 설명은 한국어. 예: `feat(cli): git log를 마을 이벤트로 변환`
- 기능 범위를 넘는 리팩터링이나 파일 정리는 하지 않는다.

## CHANGELOG.md 규칙

기능을 끝낼 때마다 `CHANGELOG.md` 맨 위 날짜 섹션 아래에 기능별로 추가한다. 형식:

```markdown
## 2026-11-21

### 프로젝트 초기 세팅
- Vite + TypeScript + Three.js 개발 환경 구성
- `npm run check` 한 번으로 린트·타입·테스트·빌드 검증
```

- 날짜는 작업한 날(Asia/Seoul) 기준, 최신 날짜가 위.
- 같은 날짜에 기능이 여러 개면 `###` 기능 섹션을 여러 개 둔다.
- 사용자가 체감하는 변화 위주로 짧게 쓴다.

## 완료 조건 (모든 기능 공통)

1. `npm run check` 통과
2. 새 로직에는 테스트 추가 (렌더링 코드는 순수 로직을 분리해서 테스트)
3. `CHANGELOG.md` 갱신
4. 관련 문서 갱신 — 해당하는 것만, 코드와 어긋나지 않게:
   - 화면·색·폰트·컴포넌트·캐릭터·3D 스타일을 바꿨으면 `DESIGN.md`
   - 폴더·프로세스·데이터 흐름·IPC·저장 구조·환경변수를 바꿨으면 `ARCHITECTURE.md`
   - 게임 규칙·수치를 바꿨으면 `docs/GAME_DESIGN.md` (기획 변경은 감독과 합의 후)
   - 실행 방법이 바뀌었으면 `README.md`
5. 새 화면은 `DESIGN.md`의 토큰·컴포넌트로 만든다 (브라우저 기본 버튼·임의 색 금지)
6. 작업 끝에 요약 보고: 바꾼 파일, 검증 결과(명령 출력 요약), 갱신한 문서, 남은 문제

## 하지 말 것

- 비밀값, 토큰, 개인 경로를 코드나 테스트 픽스처에 넣지 않는다.
- 커밋 메시지 원문을 게임 화면에 그대로 노출할 때는 길이를 자르고, 토큰·키처럼 보이는 문자열은 가린다.
- 기존 게임(특정 상용 게임)의 캐릭터·아트·이름을 재현하지 않는다. 오리지널로 만든다.
- `git push`, PR 생성, 머지는 감독(Claude)이 한다. 에이전트는 로컬 작업과 검증까지만 한다.
