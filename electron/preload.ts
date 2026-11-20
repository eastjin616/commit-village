import { contextBridge, ipcRenderer } from 'electron';
import type { VillageEvents } from '../src/shared/events';
contextBridge.exposeInMainWorld('village', {
  getEvents: () => ipcRenderer.invoke('events:get'),
  getOnboardingFolder: () => ipcRenderer.invoke('onboarding:folder'),
  getRepos: () => ipcRenderer.invoke('repos:get'),
  scanFolder: (path: string) => ipcRenderer.invoke('repos:scan', path),
  setRepos: (paths: string[]) => ipcRenderer.invoke('repos:set', paths),
  pickFolder: () => ipcRenderer.invoke('repos:pick'),
  onEventsUpdated: (callback: (events: VillageEvents) => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      events: VillageEvents,
    ) => callback(events);
    ipcRenderer.on('events:updated', listener);
    return () => ipcRenderer.removeListener('events:updated', listener);
  },
});
