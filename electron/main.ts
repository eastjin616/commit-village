import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { watch, type FSWatcher } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { load, save, git, syncEntries, type Entry } from '../core/git';
import {
  debounceByKey,
  scanFolder,
  validatePath,
  validatePaths,
} from './helpers';
import type { VillageEvents } from '../src/shared/events';

let window: BrowserWindow;
let entries: Entry[] = [];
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
async function watchRepos(): Promise<void> {
  watchers.forEach((watcher) => watcher.close());
  watchers = [];
  const schedule = debounceByKey((path) => {
    const entry = entries.find((item) => item.path === path);
    if (entry) {
      const previous = events.islands
        .find((island) => island.name === entry.name)
        ?.events.map((event) => event.id)
        .join(',');
      void sync(entry)
        .then(() => {
          const current = events.islands
            .find((island) => island.name === entry.name)
            ?.events.map((event) => event.id)
            .join(',');
          if (current !== previous)
            window.webContents.send('events:updated', events);
        })
        .catch(console.error);
    }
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
    entries = await load();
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
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event) => event.preventDefault());
    ipcMain.handle('events:get', (event) => {
      trusted(event);
      return events;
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
      setTimeout(() => {
        void window.webContents
          .capturePage()
          .then((image) => writeFile(process.env.CV_SCREENSHOT!, image.toPNG()))
          .finally(() => app.quit());
      }, Number(process.env.CV_SCREENSHOT_DELAY) || 3000);
  })
  .catch((error: unknown) => {
    console.error(error);
    app.quit();
  });
app.on('window-all-closed', () => app.quit());
