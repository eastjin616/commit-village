# cv CLI

로컬 Git 저장소의 커밋을 게임용 이벤트 JSON으로 변환한다. Node.js 22 이상과 Git이 필요하다.

```bash
npm install
npm run cv -- add ../code-drive --name code-drive
npm run cv -- list
npm run cv -- sync
npm run cv -- sync --since 14d --out ./events.json
npm run cv -- sync --since 2026-01-01 --all-authors
npm run cv -- remove code-drive
```

`npm run build`로 CLI를 빌드하면 `node dist-cli/index.js`로도 실행할 수 있다. 패키지의 `bin`은 이 빌드 파일을 가리킨다.

설정은 기본적으로 `~/.commit-village/config.json`에 저장하며 `CV_HOME`으로 디렉터리를 바꿀 수 있다. 섬 이름을 생략하면 저장소 루트 디렉터리 이름을 사용한다. 같은 저장소나 섬 이름은 중복 등록할 수 없다.

`sync`는 기본적으로 최근 30일 중 각 저장소의 `git config user.email`과 일치하는 작성자의 커밋만 읽고 `public/village-events.json`을 생성한다. 이메일이 설정되지 않았다면 먼저 Git 설정을 추가하거나 모든 작성자를 포함하는 `--all-authors`를 사용한다. `--since`는 ISO 날짜 또는 `30d` 같은 일수이며, 집계와 연속 커밋 일수도 해당 기간 안에서 계산한다. 연속 일수는 오늘 또는 어제까지 이어진 날짜만 센다. 기간 내 커밋이 없는 섬의 `idleDays`는 0이다.

메시지와 핵심어는 출력 전에 비밀처럼 보이는 문자열을 가리고 메시지는 최대 120자로 제한한다. 이벤트 JSON에는 작성자 이메일과 저장소 경로를 넣지 않는다. 마스킹은 패턴 기반이므로 공유 전 생성된 파일을 확인한다.
