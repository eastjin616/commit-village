import type { VillageApi } from '../shared/desktop';
type Repo = Awaited<ReturnType<VillageApi['scanFolder']>>[number];
const day = 86400000;
function commitTime(repo: Repo): number {
  const time = repo.lastCommit ? Date.parse(repo.lastCommit) : NaN;
  return Number.isFinite(time) ? time : 0;
}
export function prepareRepos(
  repos: Repo[],
  now: Date,
): (Repo & { selected: boolean })[] {
  return repos
    .map((repo) => ({
      ...repo,
      selected:
        commitTime(repo) > 0 && commitTime(repo) >= now.getTime() - 30 * day,
    }))
    .sort((a, b) => commitTime(b) - commitTime(a));
}
export function relativeCommitDate(value: string | null, now: Date): string {
  const time = value ? Date.parse(value) : NaN;
  if (!Number.isFinite(time)) return '아직 커밋이 없어요';
  const days = Math.max(0, Math.floor((now.getTime() - time) / day));
  if (days === 0) return '오늘 커밋';
  if (days === 1) return '어제 커밋';
  return `${days}일 전 커밋`;
}
export function onboarding(
  api: VillageApi,
  initialFolder: string | null = null,
): Promise<void> {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.id = 'onboarding';
    const panel = document.createElement('section');
    panel.className = 'panel onboarding-card';
    const title = document.createElement('h1');
    title.textContent = '나만의 마을을 시작해요';
    const description = document.createElement('p');
    description.textContent =
      '커밋할 때마다 마을이 자라요. 섬으로 만들 저장소를 골라 주세요.';
    const choose = document.createElement('button');
    choose.className = 'btn onboarding-choose';
    choose.textContent = '폴더 고르기';
    const folderLabel = document.createElement('p');
    folderLabel.className = 'onboarding-path';
    folderLabel.textContent = '저장소가 담긴 폴더를 선택해 주세요.';
    const list = document.createElement('div');
    list.className = 'onboarding-list';
    const start = document.createElement('button');
    start.className = 'btn onboarding-start';
    start.textContent = '시작';
    start.disabled = true;
    const error = document.createElement('p');
    error.className = 'onboarding-message';
    error.setAttribute('role', 'status');
    const scan = async (folder: string) => {
      folderLabel.textContent = folder;
      list.replaceChildren();
      start.disabled = true;
      error.textContent = '저장소를 찾고 있어요…';
      try {
        const now = new Date();
        const repos = prepareRepos(await api.scanFolder(folder), now);
        for (const repo of repos) {
          const label = document.createElement('label');
          label.className = 'onboarding-repo';
          const box = document.createElement('input');
          box.type = 'checkbox';
          box.value = repo.path;
          box.checked = repo.selected;
          box.onchange = () => {
            start.disabled = !list.querySelector('input:checked');
          };
          const details = document.createElement('span');
          const name = document.createElement('strong');
          name.textContent = repo.name;
          const date = document.createElement('small');
          date.textContent = relativeCommitDate(repo.lastCommit, now);
          details.append(name, date);
          label.append(box, details);
          list.append(label);
        }
        start.disabled = !list.querySelector('input:checked');
        error.textContent = repos.length
          ? ''
          : '이 폴더에서 저장소를 찾지 못했어요. 다른 폴더를 골라 주세요.';
      } catch {
        error.textContent = '폴더를 읽지 못했어요. 다른 폴더를 골라 주세요.';
      }
    };
    choose.onclick = async () => {
      try {
        const folder = await api.pickFolder();
        if (folder) await scan(folder);
      } catch {
        error.textContent = '폴더를 열지 못했어요.';
      }
    };
    start.onclick = async () => {
      start.disabled = true;
      try {
        await api.setRepos(
          Array.from(
            list.querySelectorAll<HTMLInputElement>('input:checked'),
            (input) => input.value,
          ),
        );
        overlay.remove();
        resolve();
      } catch {
        start.disabled = false;
        error.textContent =
          '저장소를 등록하지 못했어요. Git 설정을 확인해주세요.';
      }
    };
    panel.append(title, description, choose, folderLabel, list, error, start);
    overlay.append(panel);
    document.body.append(overlay);
    if (initialFolder) void scan(initialFolder);
  });
}
