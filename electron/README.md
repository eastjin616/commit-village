# 데스크톱 프로세스

메인 프로세스는 CLI와 공유하는 `core/git.ts`로 설정과 Git 기록을 읽고 저장소별 변경을 감시한다. 프리로드는 `contextBridge`로 렌더러에 필요한 API만 제공한다. 렌더러는 웹과 같은 `src/`를 사용한다.

IPC: `events:get`, `events:updated`, `repos:get`, `repos:scan`, `repos:set`, `repos:pick`. 경로와 목록 크기를 메인에서 검증하고 등록할 경로가 실제 저장소 루트인지 확인한다.

창은 context isolation과 sandbox를 켜고 Node integration을 끈다. CSP를 적용하고 새 창과 탐색을 차단하며, IPC 호출은 메인 프레임에서만 받는다. `CV_HOME`은 CLI와 같은 설정 위치를 지정한다. `CV_SCREENSHOT`과 `CV_HASH`는 개발 검증용이다.
