import { useEffect } from 'react';
import changelog from '../../CHANGELOG.md?raw';
import { notesFor } from '../lib/changelog';

const SHORTCUTS: [keys: string, does: string][] = [
  ['N H W Q S P R', 'Now, Hourly, Week, Air (Q), Sky (S), Places, Radar'],
  ['1 – 7', 'Temp, Feels like, Wind, Humidity, UV, Rain, Pressure'],
  ['← →', 'Previous or next measure (Now) or hour (Hourly)'],
  ['A', 'Add a place (Places)'],
  ['V', 'Grid, List or Globe (Places)'],
  ['Space', 'Play or pause the radar'],
  [', .', 'Previous or next radar picture'],
  ['+ −', 'Zoom the radar map'],
  ['C', 'Centre the radar on this place'],
  ['B', 'Alerts and notifications'],
  ['U', '°C or °F'],
  ['K', '12 or 24 hour'],
  ['Z', 'Start the screensaver'],
  [',', 'Style: themes, sounds, looks, backup'],
  ['T', 'Next theme'],
  ['M', 'Clicks on or off'],
  ['?', 'This panel'],
  ['Esc', 'Close a panel'],
];

export function HelpSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Help">
        <div className="sheet-head">
          <h2>Shortcuts</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>
        <dl className="shortcuts">
          {SHORTCUTS.map(([keys, does]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
        <h2>What’s new in {__APP_VERSION__}</h2>
        {notesFor(changelog, __APP_VERSION__).map((group) => (
          <section key={group.heading}>
            <h3>{group.heading}</h3>
            <ul className="news">
              {group.items.map((item) => (
                <li key={item.title + item.text}>
                  <strong>{item.title}</strong> {/* Every other piece sits between ** marks. */}
                  {item.text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
