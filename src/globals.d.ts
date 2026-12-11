declare const __APP_VERSION__: string;

interface Window {
  desktop?: import('./shared/update').DesktopBridge;
}
