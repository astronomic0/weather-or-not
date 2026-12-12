import path from 'node:path';
import { app, Menu, nativeImage, Tray, type MenuItemConstructorOptions } from 'electron';
import type { TrayState } from '../../src/shared/tray';

let tray: Tray | null = null;
let last = '';

export function createTray(open: () => void) {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'trayTemplate.png'));
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('Weather or Not');

  const render = (state: TrayState) => {
    const key = JSON.stringify(state);
    if (key === last) return;
    last = key;
    tray?.setTitle(state.title, { fontType: 'monospacedDigit' });
    const items: MenuItemConstructorOptions[] = state.lines.map((label) => ({ label, enabled: false }));
    if (items.length) items.push({ type: 'separator' });
    items.push({ label: 'Open Weather or Not', click: open }, { label: 'Quit', click: () => app.quit() });
    tray?.setContextMenu(Menu.buildFromTemplate(items));
  };

  render({ title: '', lines: [] });
  return render;
}
