# 저장소 이력

커밋 마을 저장소가 두 개인 이유와 각각의 상태를 적어 둔다.

## 요약

| 저장소 | 공개 | 상태 | 용도 |
|---|---|---|---|
| `eastjin616/commit-village` | 공개 | 사용 중 | 개발·CI·GitHub Pages·Releases 전부 여기서 한다 |
| `eastjin616/commit-village-private` | 비공개 | 보관(archive, 읽기 전용) | 공개 전 PR 기록 열람용 |

개발은 `commit-village` 하나에서만 한다. 옛 저장소는 백업이 아니라 기록 보관소다.

## 왜 두 개인가

- 2026-11-28, 저장소를 공개하기 전에 커밋 작성자 이메일을 GitHub noreply 주소로 바꾸려고 히스토리를 다시 썼다.
- 다시 쓴 히스토리로 새 저장소를 만들어 공개했다. 그래서 공개 저장소의 PR 번호는 #1부터 다시 시작한다.
- 원래 저장소에는 PR #1~#43의 리뷰·토론 기록이 있다. PR 기록은 옮길 수 없어서, 이름을 `commit-village-private`로 바꿔 비공개로 남겼다.
- 문서에서 PR 번호를 쓸 때 비공개 시절 것은 `#N`, 공개 저장소 것은 `공개 #N`으로 구분한다.

## 보관 처리 (2026-11-29)

- `commit-village-private`를 GitHub에서 archive 처리했다. 읽기 전용이 되어 푸시·이슈·PR·Actions가 모두 멈춘다.
- 비공개 저장소에서 Actions가 돌면 무료 사용 분량이 줄어든다. 보관해 두면 실수로 푸시해도 CI가 돌지 않는다.
- 다시 써야 하면 저장소 Settings → Danger Zone → Unarchive, 또는 `gh repo unarchive eastjin616/commit-village-private`.
- 삭제하지 않는다. 삭제하면 옛 PR 기록이 영구히 사라진다.

## 로컬 git 원격

| 이름 | 가리키는 곳 |
|---|---|
| `origin` | `commit-village` (공개, 기본) |
| `private` | `commit-village-private` (보관됨, 푸시 불가) |
