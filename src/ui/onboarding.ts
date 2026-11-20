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
export function selectionState(selections: boolean[]): {
  count: number;
  canStart: boolean;
} {
  const count = selections.filter(Boolean).length;
  return { count, canStart: count > 0 };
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
    const header = document.createElement('div');
    header.className = 'onboarding-header';
    const controls = document.createElement('div');
    controls.className = 'onboarding-controls';
    const selectAll = document.createElement('button');
    selectAll.textContent = '전체 선택';
    const clearAll = document.createElement('button');
    clearAll.textContent = '전체 해제';
    controls.append(selectAll, clearAll);
    const list = document.createElement('div');
    list.className = 'onboarding-list';
    const start = document.createElement('button');
    start.className = 'btn onboarding-start';
    start.textContent = '시작';
    start.disabled = true;
    const footer = document.createElement('div');
    footer.className = 'onboarding-footer';
    const countLabel = document.createElement('span');
    const guidance = document.createElement('p');
    guidance.className = 'onboarding-guidance';
    guidance.textContent = '섬으로 만들 저장소를 하나 이상 골라 주세요';
    const error = document.createElement('p');
    error.className = 'onboarding-message';
    error.setAttribute('role', 'status');
    const updateSelection = () => {
      const boxes = Array.from(
        list.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
      );
      const state = selectionState(boxes.map((box) => box.checked));
      countLabel.textContent = `${state.count}개 선택됨`;
      start.disabled = !state.canStart;
      guidance.hidden = state.canStart;
      selectAll.disabled = boxes.length === 0;
      clearAll.disabled = boxes.length === 0;
    };
    const setAll = (checked: boolean) => {
      list
        .querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
        .forEach((box) => {
          box.checked = checked;
        });
      updateSelection();
    };
    selectAll.onclick = () => setAll(true);
    clearAll.onclick = () => setAll(false);
    const scan = async (folder: string) => {
      folderLabel.textContent = folder;
      list.replaceChildren();
      updateSelection();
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
          box.onchange = updateSelection;
          const details = document.createElement('span');
          const name = document.createElement('strong');
          name.textContent = repo.name;
          const date = document.createElement('small');
          date.textContent = relativeCommitDate(repo.lastCommit, now);
          details.append(name, date);
          label.append(box, details);
          list.append(label);
        }
        updateSelection();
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
    header.append(title, description, choose, folderLabel, error, controls);
    footer.append(countLabel, start, guidance);
    panel.append(header, list, footer);
    updateSelection();
    overlay.append(panel);
    document.body.append(overlay);
    if (initialFolder) void scan(initialFolder);
  });
}
