import { useEffect, useState } from 'react';
import { sounds } from '../lib/sound';
import { askPermission, notify, permission, type Permission } from './notify';
import { anyOn, inQuiet, toMinutes, type AlertSettings } from './rules';

const SAYS: Record<Permission, string> = {
  granted: 'Notifications are allowed.',
  denied: 'Notifications are blocked for this site. Allow them in your browser’s site settings.',
  default: 'Your browser will ask to allow notifications when you turn one on.',
  unsupported: 'This browser cannot show notifications.',
  system: 'If nothing appears, open System Settings → Notifications → Weather or Not and allow them.',
};

export function AlertsSheet({ settings, change, placeName, onClose }: {
  settings: AlertSettings;
  change: (patch: Partial<AlertSettings>) => void;
  placeName: string | null;
  onClose: () => void;
}) {
  const [allowed, setAllowed] = useState<Permission>(permission);
  const [tested, setTested] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);

  const toggle = (key: 'rainSoon' | 'severe' | 'morning') => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const on = e.target.checked;
    change({ [key]: on });
    sounds.tap();
    if (on) setAllowed(await askPermission());
  };
  const morningQuiet = settings.morning && inQuiet(toMinutes(settings.morningAt), settings);

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Alerts">
        <div className="sheet-head">
          <h2>Alerts</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>
        <p className="sub">{placeName ? `For ${placeName}, the place on your Now screen.` : 'Choose a place first.'}</p>
        <div className="rows">
          <label>
            <input type="checkbox" checked={settings.rainSoon} onChange={toggle('rainSoon')} />
            <span>
              <strong>Rain soon</strong>
              <em>When rain turns likely in the next three hours</em>
            </span>
          </label>
          <label>
            <input type="checkbox" checked={settings.severe} onChange={toggle('severe')} />
            <span>
              <strong>Rough weather</strong>
              <em>Storms, heavy rain or snow, freezing rain and strong wind in the next twelve hours</em>
            </span>
          </label>
          <label>
            <input type="checkbox" checked={settings.morning} onChange={toggle('morning')} />
            <span>
              <strong>Morning summary</strong>
              <em>Today’s conditions, high, low and rain chance, once a day</em>
            </span>
          </label>
          <div className="times">
            <label>
              Morning summary at
              <input type="time" className="name" value={settings.morningAt} onChange={(e) => e.target.value && change({ morningAt: e.target.value })} />
            </label>
          </div>
          <label>
            <input type="checkbox" checked={settings.quiet} onChange={(e) => change({ quiet: e.target.checked })} />
            <span>
              <strong>Quiet hours</strong>
              <em>No alerts between these times</em>
            </span>
          </label>
          {settings.quiet && (
            <div className="times">
              <label>
                From
                <input type="time" className="name" value={settings.quietFrom} onChange={(e) => e.target.value && change({ quietFrom: e.target.value })} />
              </label>
              <label>
                To
                <input type="time" className="name" value={settings.quietTo} onChange={(e) => e.target.value && change({ quietTo: e.target.value })} />
              </label>
            </div>
          )}
        </div>
        {morningQuiet && <p className="sub warn">The morning summary time is inside quiet hours, so it will not be sent.</p>}
        <div className="chips">
          <button
            className="chip"
            onClick={async () => {
              setAllowed(await askPermission());
              setTested(notify('Weather or Not', 'Alerts are working.'));
              sounds.tap();
            }}
          >
            Send a test
          </button>
        </div>
        <p className="sub">{tested && allowed !== 'denied' ? 'Sent. ' : ''}{SAYS[allowed]}</p>
        <p className="sub">{anyOn(settings) ? 'Alerts are checked while the app is open, including when its window is closed (Mac), but not after you quit it.' : 'Alerts are off.'}</p>
        <p className="sub">These come from forecast data, not an official warning service. Do not rely on them for safety.</p>
      </div>
    </div>
  );
}
