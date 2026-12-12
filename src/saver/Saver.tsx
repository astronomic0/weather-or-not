import { useEffect, useRef } from 'react';
import type { Settings } from '../lib/settings';
import { skyFor, type Sky } from '../theme/tint';
import { describe, toF, weekday, type Place, type Weather } from '../weather/model';
import { spread, type Face } from './model';

const PARTICLES: Partial<Record<Sky, number>> = { rain: 70, storm: 90, snow: 55, night: 60, cloud: 5, fog: 4 };

/** Slow-moving weather behind the temperature: rain, snow, stars, clouds or a sun glow. */
function Scene({ sky }: { sky: Sky }) {
  const count = PARTICLES[sky] ?? 0;
  return (
    <div className={`scene ${sky}`} aria-hidden>
      {sky === 'clear' && <i className="glow" />}
      {Array.from({ length: count }, (_, n) => (
        <i
          key={n}
          style={{ left: `${spread(n, 1) * 100}%`, top: `${spread(n, 2) * 100}%`, animationDelay: `${-spread(n, 3) * 12}s`, animationDuration: `${6 + spread(n, 4) * 8}s`, '--s': 0.5 + spread(n, 5) } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

export function SaverFace({ face, weather, place, unit }: { face: Face; weather: Weather | null; place: Place | null; unit: Settings['unit'] }) {
  const deg = (c: number) => `${Math.round(unit === 'F' ? toF(c) : c)}°`;
  if (!weather) return <div className="drift"><div><strong>—°</strong><span>{place ? 'Loading…' : 'Choose a place'}</span></div></div>;
  const what = describe(weather.code, weather.isDay);
  if (face === 'Week')
    return (
      <ol className="saver-week" aria-label="Seven days">
        {weather.days.map((d, i) => (
          <li key={d.date}>
            <span>{i === 0 ? 'Today' : weekday(d.date)}</span>
            <strong>{deg(d.high)}</strong>
            <span>{deg(d.low)}</span>
            <span className="what">{describe(d.code)}</span>
          </li>
        ))}
      </ol>
    );
  const main = (
    <div>
      <strong>{deg(weather.temp)}</strong>
      <span>
        {what}
        {place ? ` · ${place.name}` : ''}
      </span>
    </div>
  );
  return face === 'Sky' ? (
    <div className="sky-face">
      <Scene sky={skyFor(weather.code, weather.isDay)} />
      {main}
    </div>
  ) : (
    <div className="drift">{main}</div>
  );
}

/** Covers everything until a click, a key or a real mouse movement. */
export function Saver({ onClose, ...face }: { face: Face; weather: Weather | null; place: Place | null; unit: Settings['unit']; onClose: () => void }) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    let from: [number, number] | null = null;
    const move = (e: PointerEvent) => {
      from ??= [e.screenX, e.screenY];
      // A nudge of the desk should not end it.
      if (Math.hypot(e.screenX - from[0], e.screenY - from[1]) > 40) close.current();
    };
    const stop = (e: Event) => {
      // The key or click that wakes the app must not also do something in it.
      e.preventDefault();
      e.stopPropagation();
      close.current();
    };
    const left = () => !document.fullscreenElement && close.current();
    addEventListener('pointermove', move);
    addEventListener('keydown', stop, true);
    addEventListener('click', stop, true);
    document.addEventListener('fullscreenchange', left);
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('keydown', stop, true);
      removeEventListener('click', stop, true);
      document.removeEventListener('fullscreenchange', left);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);

  return (
    <div className="saver" role="dialog" aria-label="Screensaver. Press any key to leave.">
      <SaverFace {...face} />
    </div>
  );
}
