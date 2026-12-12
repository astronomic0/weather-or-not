/** Shows a notification: through the Mac app when there is one, otherwise the browser's. */
export function notify(title: string, body: string): boolean {
  if (window.desktop) {
    window.desktop.notify(title, body);
    return true;
  }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const n = new Notification(title, { body });
  n.onclick = () => window.focus();
  return true;
}

export type Permission = 'granted' | 'denied' | 'default' | 'unsupported' | 'system';

/** The Mac app's permission lives in System Settings, which the app cannot read. */
export function permission(): Permission {
  if (window.desktop) return 'system';
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

export async function askPermission(): Promise<Permission> {
  if (window.desktop || typeof Notification === 'undefined') return permission();
  return Notification.requestPermission();
}
