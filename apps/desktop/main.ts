import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, ipcMain, Menu, Notification, screen, session } from 'electron';
import type { TrayState } from '../../src/shared/tray';
import { MAX_TRAY_LINES } from '../../src/shared/tray';
import { usableBounds } from './bounds';
import { createTray } from './tray';
import * as updater from './updater';

declare const __AUTO_INSTALL__: boolean;

const DAY = 24 * 60 * 60 * 1000;
let window: BrowserWindow | null = null;
let quitting = false;

function showWindow() {
  if (!window) return createWindow();
  window.show();
  app.focus({ steal: true });
  window.focus();
}

const boundsFile = () => path.join(app.getPath('userData'), 'window.json');

function savedBounds() {
  try {
    return usableBounds(JSON.parse(readFileSync(boundsFile(), 'utf8')), screen.getAllDisplays().map((d) => d.workArea));
  } catch {
    return null; // First launch.
  }
}

function saveBounds() {
  if (!window || window.isFullScreen() || window.isMinimized()) return;
  try {
    writeFileSync(boundsFile(), JSON.stringify(window.getBounds()));
  } catch {
    // Not worth interrupting anything over.
  }
}

function createWindow() {
  window = new BrowserWindow({
    width: 980,
    height: 640,
    minWidth: 420,
    minHeight: 480,
    ...savedBounds(),
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0d0d0f',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // Alerts must be checked while the window is hidden.
      backgroundThrottling: false,
      // Scrolling the dial should click even before the first mouse press.
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  window.once('ready-to-show', () => window?.show());
  // Closing only hides the window, so alerts can still fire. Quit with ⌘Q.
  window.on('close', (event) => {
    saveBounds();
    if (quitting) return;
    event.preventDefault();
    const current = window!;
    if (current.isFullScreen()) {
      current.once('leave-full-screen', () => current.hide());
      current.setFullScreen(false);
    } else {
      current.hide();
    }
  });
  window.on('closed', () => (window = null));
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  // The page may reload itself (after importing a backup) but never go elsewhere.
  window.webContents.on('will-navigate', (event) => {
    if (event.url !== window?.webContents.getURL()) event.preventDefault();
  });
  void window.loadFile(path.join(__dirname, '../desktop/index.html'));
}

function createMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: app.name,
        submenu: [
          { role: 'about' },
          { label: 'Check for Updates…', click: () => void updater.check() },
          { type: 'separator' },
          { role: 'hide' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit' },
        ],
      },
      { role: 'editMenu' },
      { role: 'viewMenu' },
      { role: 'windowMenu' },
    ]),
  );
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.on('activate', showWindow);
  app.on('before-quit', () => (quitting = true));
  app.on('window-all-closed', () => {});

  ipcMain.on('notify', (_, title: unknown, body: unknown) => {
    if (typeof title !== 'string' || typeof body !== 'string' || !Notification.isSupported()) return;
    const note = new Notification({ title: title.slice(0, 100), body: body.slice(0, 300) });
    note.on('click', showWindow);
    note.show();
  });
  ipcMain.handle('update:get', () => updater.getState());
  ipcMain.handle('update:check', () => updater.check());
  ipcMain.handle('update:apply', () => updater.apply());
  updater.subscribe((state) => {
    window?.webContents.send('update:state', state);
    if (__AUTO_INSTALL__) {
      console.log('update', JSON.stringify(state));
      if (state.status === 'ready') void updater.apply();
    }
  });

  void app.whenReady().then(() => {
    createMenu();
    // Only location may be asked for, and only by the app's own page. Notifications go through the main process.
    session.defaultSession.setPermissionRequestHandler((_, permission, allow) => allow(permission === 'geolocation'));
    createWindow();
    const renderTray = createTray(showWindow);
    ipcMain.on('tray:set', (_, state: unknown) => {
      const s = state as Partial<TrayState> | null;
      if (typeof s?.title !== 'string' || !Array.isArray(s.lines)) return;
      renderTray({
        title: s.title.slice(0, 12),
        lines: s.lines.filter((l): l is string => typeof l === 'string').slice(0, MAX_TRAY_LINES).map((l) => l.slice(0, 80)),
      });
    });
    void updater.check();
    setInterval(() => void updater.check(), DAY);
  });
}
