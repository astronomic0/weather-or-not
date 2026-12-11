import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import type { UpdateState } from './shared/update';

export function UpdateButton() {
  return window.desktop ? <DesktopUpdate /> : <WebUpdate />;
}

function DesktopUpdate() {
  const [state, setState] = useState<UpdateState>({ status: 'idle' });

  useEffect(() => {
    const unsubscribe = window.desktop!.onUpdateState(setState);
    void window.desktop!.getUpdateState().then(setState);
    return unsubscribe;
  }, []);

  // "Up to date" is worth a glance, not a permanent label.
  const [stale, setStale] = useState(false);
  useEffect(() => {
    setStale(false);
    if (state.status !== 'current') return;
    const timer = setTimeout(() => setStale(true), 6000);
    return () => clearTimeout(timer);
  }, [state]);

  const apply = () => void window.desktop!.applyUpdate();
  switch (state.status) {
    case 'checking':
      return <span>Checking for updates…</span>;
    case 'current':
      return stale ? null : <span>Up to date</span>;
    case 'downloading':
      return <span>Downloading v{state.version}…</span>;
    case 'ready':
      return <button className="pill" onClick={apply}>v{state.version} is ready. Restart to install</button>;
    case 'manual':
      return <button className="pill" onClick={apply}>v{state.version} is out. Download it</button>;
    case 'error':
      return (
        <button className="pill" title={state.message} onClick={() => void window.desktop!.checkForUpdates()}>
          Update check failed. Try again
        </button>
      );
    default:
      return null;
  }
}

function WebUpdate() {
  const [waiting, setWaiting] = useState(false);
  const update = useRef<((reload?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (update.current) return;
    update.current = registerSW({
      onNeedRefresh: () => setWaiting(true),
      onRegisteredSW: (_url, registration) => {
        if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000);
      },
    });
  }, []);

  return waiting ? <button className="pill" onClick={() => void update.current?.(true)}>A new version is ready. Reload</button> : null;
}
