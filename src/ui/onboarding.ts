import type { VillageApi } from '../shared/desktop';
export function onboarding(api: VillageApi): Promise<void> {
  return new Promise((resolve) => {
    const panel = document.createElement('div');
    panel.className = 'panel';
    Object.assign(panel.style, {
      position: 'fixed',
      inset: '15% 20%',
      zIndex: '100',
      padding: '2rem',
      overflow: 'auto',
    });
    const title = document.createElement('h1');
    title.textContent = '마을에 가져올 저장소를 골라주세요';
    const choose = document.createElement('button');
    choose.textContent = '폴더 고르기';
    const list = document.createElement('div');
    const start = document.createElement('button');
    start.textContent = '시작';
    start.disabled = true;
    const error = document.createElement('p');
    choose.onclick = async () => {
      try {
        const folder = await api.pickFolder();
        if (!folder) return;
        const repos = await api.scanFolder(folder);
        list.replaceChildren();
        for (const repo of repos) {
          const label = document.createElement('label');
          label.style.display = 'block';
          const box = document.createElement('input');
          box.type = 'checkbox';
          box.value = repo.path;
          box.onchange = () => {
            start.disabled = !list.querySelector('input:checked');
          };
          label.append(
            box,
            document.createTextNode(
              `${repo.name} · ${repo.lastCommit ? new Date(repo.lastCommit).toLocaleDateString() : '커밋 없음'}`,
            ),
          );
          list.append(label);
        }
        error.textContent = repos.length ? '' : '저장소를 찾지 못했어요.';
      } catch {
        error.textContent = '폴더를 읽지 못했어요.';
      }
    };
    start.onclick = async () => {
      try {
        await api.setRepos(
          Array.from(
            list.querySelectorAll('input:checked'),
            (input) => (input as HTMLInputElement).value,
          ),
        );
        panel.remove();
        resolve();
      } catch {
        error.textContent =
          '저장소를 등록하지 못했어요. Git 설정을 확인해주세요.';
      }
    };
    panel.append(title, choose, list, start, error);
    document.body.append(panel);
  });
}
