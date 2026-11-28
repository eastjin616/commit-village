import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  Tray,
} from 'electron';
import { watch, type FSWatcher } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import {
  load,
  save,
  git,
  syncEntries,
  loadNotifications,
  saveNotifications,
  type Entry,
} from '../core/git';
import { createNotification, shouldHideOnClose } from './desktop';
import {
  debounceByKey,
  scanFolder,
  validatePath,
  validatePaths,
} from './helpers';
import { formatVersion } from './version';
declare const __BUILD_DATE__: string;
import type { VillageEvents } from '../src/shared/events';

let window: BrowserWindow;
let entries: Entry[] = [];
let tray: Tray;
let quitting = false;
let notifications = true;
function openWindow(): void {
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}
function updateTray(): void {
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '마을 열기', click: openWindow },
      {
        label: '지금 동기화',
        click: () => {
          void refreshAll().catch(console.error);
        },
      },
      {
        label: '새 소문 알림',
        type: 'checkbox',
        checked: notifications,
        click: (item) => {
          notifications = item.checked;
          void saveNotifications(notifications).catch(console.error);
        },
      },
      {
        label: '로그인 시 자동 실행',
        type: 'checkbox',
        checked: app.getLoginItemSettings().openAtLogin,
        click: (item) => {
          app.setLoginItemSettings({ openAtLogin: item.checked });
          updateTray();
        },
      },
      { type: 'separator' },
      {
        label: formatVersion(app.getVersion(), __BUILD_DATE__),
        enabled: false,
      },
      {
        label: '종료',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
}

const events: VillageEvents = {
  version: 1,
  generatedAt: new Date().toISOString(),
  islands: [],
};
let watchers: FSWatcher[] = [];
async function sync(entry: Entry): Promise<void> {
  const now = new Date();
  const [island] = await syncEntries(
    [entry],
    new Date(now.getTime() - 30 * 86400000).toISOString(),
    now,
  );
  if (!island) return;
  const index = entries.findIndex((item) => item.path === entry.path);
  if (index < 0) return;
  events.islands[index] = island;
  events.generatedAt = now.toISOString();
}
async function syncAll(): Promise<void> {
  events.islands = [];
  for (const entry of entries) await sync(entry);
}
async function refresh(entry: Entry): Promise<void> {
  const index = entries.findIndex((item) => item.path === entry.path);
  const previous = new Set(
    events.islands[index]?.events.map((event) => event.id) ?? [],
  );
  await sync(entry);
  const island = events.islands[index];
  if (!island) return;
  const added = island.events.filter((event) => !previous.has(event.id));
  window.webContents.send('events:updated', events);
  if (
    notifications &&
    (!window.isVisible() || !window.isFocused()) &&
    Notification.isSupported()
  ) {
    const content = createNotification(
      island.name,
      added.map((event) => event.keyword),
    );
    if (content) {
      const notification = new Notification(content);
      notification.on('click', openWindow);
      notification.show();
    }
  }
}
async function refreshAll(): Promise<void> {
  for (const entry of entries) await refresh(entry);
}
async function watchRepos(): Promise<void> {
  watchers.forEach((watcher) => watcher.close());
  watchers = [];
  const schedule = debounceByKey((path) => {
    const entry = entries.find((item) => item.path === path);
    if (entry) void refresh(entry).catch(console.error);
  }, 1500);
  for (const entry of entries) {
    const dir = (
      await git(entry.path, ['rev-parse', '--absolute-git-dir'])
    ).trim();
    for (const target of ['.', 'refs/heads', 'logs']) {
      try {
        watchers.push(watch(resolve(dir, target), () => schedule(entry.path)));
      } catch {
        /* absent in an empty repository */
      }
    }
  }
}
function trusted(event: Electron.IpcMainInvokeEvent): void {
  if (
    event.sender !== window.webContents ||
    event.senderFrame !== window.webContents.mainFrame
  )
    throw new Error('Invalid sender');
}
app
  .whenReady()
  .then(async () => {
    app.setAboutPanelOptions({
      applicationName: '커밋 마을',
      applicationVersion: app.getVersion(),
      version: __BUILD_DATE__,
    });
    entries = await load();
    notifications = await loadNotifications();
    await syncAll();
    window = new BrowserWindow({
      width: 1280,
      height: 800,
      webPreferences: {
        preload: resolve(import.meta.dirname, '../preload/index.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    const updateAudioMute = () => {
      window.webContents.setAudioMuted(
        window.isMinimized() || !window.isVisible(),
      );
    };
    window.on('minimize', updateAudioMute);
    window.on('hide', updateAudioMute);
    window.on('restore', updateAudioMute);
    window.on('show', updateAudioMute);
    window.on('close', (event) => {
      if (shouldHideOnClose(quitting)) {
        event.preventDefault();
        window.hide();
      }
    });
    const icon = nativeImage.createFromPath(
      resolve(app.getAppPath(), 'assets/trayTemplate.png'),
    );
    if (process.platform === 'darwin') icon.setTemplateImage(true);
    tray = new Tray(icon);
    tray.setToolTip('커밋 마을');
    tray.on('click', openWindow);
    updateTray();
    void window.webContents.setVisualZoomLevelLimits(1, 1);
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { role: 'appMenu' },
        { role: 'editMenu' },
        { role: 'windowMenu' },
      ]),
    );
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event) => event.preventDefault());
    ipcMain.handle('events:get', (event) => {
      trusted(event);
      return events;
    });
    ipcMain.handle('onboarding:folder', (event) => {
      trusted(event);
      return process.env.CV_ONBOARDING_SCAN
        ? validatePath(process.env.CV_ONBOARDING_SCAN)
        : null;
    });
    ipcMain.handle('repos:get', (event) => {
      trusted(event);
      return entries;
    });
    ipcMain.handle('repos:scan', (event, path: unknown) => {
      trusted(event);
      return scanFolder(validatePath(path));
    });
    ipcMain.handle('repos:pick', async (event) => {
      trusted(event);
      const result = await dialog.showOpenDialog(window, {
        properties: ['openDirectory'],
      });
      return result.canceled ? null : (result.filePaths[0] ?? null);
    });
    ipcMain.handle('repos:set', async (event, paths: unknown) => {
      trusted(event);
      const next: Entry[] = [];
      for (const path of validatePaths(paths)) {
        const root = (await git(path, ['rev-parse', '--show-toplevel'])).trim();
        if (
          root !== path ||
          next.some(
            (item) => item.path === root || item.name === basename(root),
          )
        )
          throw new Error('저장소 경로 또는 이름이 중복되었습니다.');
        next.push({ name: basename(root), path: root });
      }
      const now = new Date();
      const islands = await syncEntries(
        next,
        new Date(now.getTime() - 30 * 86400000).toISOString(),
        now,
      );
      await save(next);
      entries = next;
      events.islands = islands;
      events.generatedAt = now.toISOString();
      await watchRepos();
      return events;
    });
    await watchRepos();
    const hash = process.env.CV_HASH || '';
    if (process.env.ELECTRON_RENDERER_URL)
      await window.loadURL(process.env.ELECTRON_RENDERER_URL + hash);
    else
      await window.loadFile(
        resolve(import.meta.dirname, '../renderer/index.html'),
        { hash: hash.replace(/^#/, '') },
      );
    if (process.env.CV_SCREENSHOT)
      setTimeout(
        () => {
          void window.webContents
            .capturePage()
            .then((image) =>
              writeFile(process.env.CV_SCREENSHOT!, image.toPNG()),
            )
            .finally(() => {
              quitting = true;
              app.quit();
            });
        },
        Number(process.env.CV_SCREENSHOT_DELAY) || 3000,
      );
  })
  .catch((error: unknown) => {
    console.error(error);
    app.quit();
  });
app.on('before-quit', () => {
  quitting = true;
});
app.on('activate', () => {
  if (window) openWindow();
});
