# 데스크톱 프로세스

메인 프로세스는 CLI와 공유하는 `core/git.ts`로 설정과 Git 기록을 읽고 저장소별 변경을 감시한다. 프리로드는 `contextBridge`로 렌더러에 필요한 API만 제공한다. 렌더러는 웹과 같은 `src/`를 사용한다.

IPC: `events:get`, `events:updated`, `repos:get`, `repos:scan`, `repos:set`, `repos:pick`. 경로와 목록 크기를 메인에서 검증하고 등록할 경로가 실제 저장소 루트인지 확인한다.

창은 context isolation과 sandbox를 켜고 Node integration을 끈다. CSP를 적용하고 새 창과 탐색을 차단하며, IPC 호출은 메인 프레임에서만 받는다. `CV_HOME`은 CLI와 같은 설정 위치를 지정한다. `CV_SCREENSHOT`과 `CV_HASH`는 개발 검증용이다.

트레이 메뉴에서 창 열기, 수동 동기화, 알림과 로그인 시 자동 실행 설정, 종료를 제공한다. 창을 닫으면 숨겨지며 Dock 또는 트레이에서 다시 열 수 있다. 새 커밋 알림은 포커스가 없을 때 저장소별 동기화 결과를 묶어 표시하고, 알림 설정은 CLI와 공유하는 config.json에 저장한다. 기존 배열 형식 설정도 읽는다.

`npm run dist`는 Apple Silicon용 서명되지 않은 DMG를 `dist/`에 만든다. 첫 실행 시 응용 프로그램에서 앱을 우클릭하고 열기를 선택한다. 빈 설정으로 온보딩을 캡처하려면 빈 디렉터리를 `CV_HOME`에 지정하고 `CV_SCREENSHOT`에 출력 PNG 경로를 지정한다.
