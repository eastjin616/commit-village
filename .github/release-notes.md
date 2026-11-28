내 git 커밋이 소문이 되어 퍼지는 3D 코지 섬마을, **커밋 마을** macOS 앱이다.

- 설치 없이 먼저 보기: https://eastjin616.github.io/commit-village/
- 변경 이력: [CHANGELOG.md](https://github.com/eastjin616/commit-village/blob/main/CHANGELOG.md)

## 설치 (Apple Silicon Mac)

1. 아래 `commit-village-…-arm64.dmg`를 받아 열고, 커밋 마을을 응용 프로그램 폴더로 끌어 옮긴다.
2. 애플 개발자 인증서로 서명·공증하지 않은 앱이라 처음 실행할 때 macOS가 막는다.
   - 응용 프로그램 폴더에서 앱을 **우클릭 → 열기 → 열기**.
   - 그래도 열리지 않으면 **시스템 설정 → 개인정보 보호 및 보안** 아래쪽의 **그래도 열기**를 누른다.
3. 처음 실행하면 git 저장소가 있는 폴더를 고르고, 마을로 만들 저장소를 선택한다.

앱은 이 컴퓨터의 `git log`만 읽고 커밋 내용을 외부로 보내지 않는다. 받은 파일은 `SHA256SUMS.txt`의 체크섬으로 확인할 수 있다.
