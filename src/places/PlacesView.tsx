import { lazy, Suspense, useState } from 'react';
import type { Settings } from '../lib/settings';
import { sounds } from '../lib/sound';
import { usePersisted } from '../lib/usePersisted';
import { isDark, type Theme } from '../theme/themes';
import { useShortcuts } from '../ui/useShortcuts';
import { locate } from '../weather/locate';
import { clockLabel, describe, MAX_PLACES, placeKey, samePlace, toF, type Overview, type Place } from '../weather/model';
import type { Pin } from './Globe';

// The 3D globe and its map load the first time they are wanted.
const Globe = lazy(() => import('./Globe').then((m) => ({ default: m.Globe })));

const VIEWS = ['Grid', 'List', 'Globe'] as const;

export function PlacesView({ places, current, overviews, failed, retry, settings, theme, color, open, remove, search, found }: {
  places: Place[];
  current: Place | null;
  overviews: Record<string, Overview>;
  failed: boolean;
  retry: () => void;
  settings: Settings;
  theme: Theme;
  color: string;
  open: (place: Place) => void;
  remove: (place: Place) => void;
  /** Opens the search sheet. */
  search: () => void;
  /** Called with the device's own location. */
  found: (place: Place) => void;
}) {
  const [view, setView] = usePersisted<(typeof VIEWS)[number]>('places-view', (raw) => VIEWS.find((v) => v === raw) ?? 'Grid');
  const [focus, setFocus] = useState<string>();
  const [problem, setProblem] = useState('');
  const [finding, setFinding] = useState(false);
  const deg = (c: number) => `${Math.round(settings.unit === 'F' ? toF(c) : c)}°`;

  useShortcuts({ v: () => setView((v) => VIEWS[(VIEWS.indexOf(v) + 1) % VIEWS.length]!), a: search });

  const removeButton = (p: Place) => (
    <button
      className="remove"
      aria-label={`Remove ${p.name}`}
      onClick={(e) => {
        e.stopPropagation();
        remove(p);
      }}
    >
      ×
    </button>
  );
  const look = (p: Place) => overviews[placeKey(p)];

  const pins: Pin[] = places.map((p) => ({ id: placeKey(p), lat: p.lat, lon: p.lon, label: look(p) ? `${p.name} ${deg(look(p)!.temp)}` : p.name }));
  const focused = pins.find((p) => p.id === focus) ?? pins.find((p) => current && p.id === placeKey(current)) ?? pins[0];

  return (
    <>
      <main>
        <div className="stage overview">
          <div className="chips" role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button key={v} className={v === view ? 'chip active' : 'chip'} onClick={() => setView(v)} title="V">
                {v}
              </button>
            ))}
          </div>
          {places.length === 0 && <p className="sub">No places yet. Add one below.</p>}
          {view === 'Grid' && (
            <div className="grid">
              {places.map((p) => {
                const o = look(p);
                return (
                  <div key={placeKey(p)} className="tile" role="button" tabIndex={0} aria-current={current && samePlace(p, current) ? 'true' : undefined} onClick={() => open(p)} onKeyDown={(e) => e.key === 'Enter' && open(p)}>
                    {removeButton(p)}
                    <span className="town">{p.name}</span>
                    <strong>{o ? deg(o.temp) : '—°'}</strong>
                    <em>{o ? describe(o.code, o.isDay) : 'Loading…'}</em>
                    <em>{o ? `H ${deg(o.high)}  L ${deg(o.low)} · ${clockLabel(o.time, settings.hour12)}` : ''}</em>
                  </div>
                );
              })}
            </div>
          )}
          {view === 'List' && (
            <ul className="cities">
              {places.map((p) => {
                const o = look(p);
                return (
                  <li key={placeKey(p)} aria-current={current && samePlace(p, current) ? 'true' : undefined}>
                    <button className="row" onClick={() => open(p)}>
                      <span>
                        <strong>{p.name}</strong>
                        <em>{o ? `${describe(o.code, o.isDay)} · H ${deg(o.high)} L ${deg(o.low)} · ${clockLabel(o.time, settings.hour12)}` : p.region || 'Loading…'}</em>
                      </span>
                      <b>{o ? deg(o.temp) : '—°'}</b>
                    </button>
                    {removeButton(p)}
                  </li>
                );
              })}
            </ul>
          )}
          {view === 'Globe' && (
            <>
              <Suspense fallback={<div className="globe" />}>
                <Globe
                  pins={pins}
                  focus={focused}
                  color={color}
                  dark={isDark(theme.bg)}
                  ocean={theme.ocean}
                  land={theme.land}
                  onPick={(id) => {
                    const p = places.find((q) => placeKey(q) === id);
                    if (p) open(p);
                  }}
                />
              </Suspense>
              <div className="chips">
                {places.map((p) => (
                  <button
                    key={placeKey(p)}
                    className="chip"
                    onClick={() => {
                      setFocus(placeKey(p));
                      sounds.tap();
                    }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {failed && (
            <button className="note" onClick={retry}>
              Could not refresh these. Try again
            </button>
          )}
        </div>
      </main>
      <div className="note chrome">
        {places.length >= MAX_PLACES ? (
          `${MAX_PLACES} places is the most. Remove one to add another.`
        ) : (
          <div className="chips">
            <button className="pill" onClick={search} title="A">
              + Add a place
            </button>
            <button
              className="chip"
              disabled={finding}
              onClick={() => {
                setFinding(true);
                setProblem('');
                locate()
                  .then(found)
                  .catch((e: Error) => setProblem(e.message))
                  .finally(() => setFinding(false));
              }}
            >
              {finding ? 'Finding you…' : 'Use my location'}
            </button>
          </div>
        )}
        {problem && <p className="sub warn">{problem}</p>}
      </div>
    </>
  );
}
