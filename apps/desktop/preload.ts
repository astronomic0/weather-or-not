import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge, UpdateState } from '../../src/shared/update';

const bridge: DesktopBridge = {
  getUpdateState: () => ipcRenderer.invoke('update:get'),
  onUpdateState: (listener) => {
    const handler = (_: unknown, state: UpdateState) => listener(state);
    ipcRenderer.on('update:state', handler);
    return () => void ipcRenderer.removeListener('update:state', handler);
  },
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  applyUpdate: () => ipcRenderer.invoke('update:apply'),
  setTray: (state) => ipcRenderer.send('tray:set', state),
  notify: (title, body) => ipcRenderer.send('notify', title, body),
};

contextBridge.exposeInMainWorld('desktop', bridge);
