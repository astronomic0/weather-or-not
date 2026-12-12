import { lazy, Suspense, useEffect, useRef } from 'react';
import type { Settings } from '../lib/settings';
// The 3D dial pulls in Three.js, so it loads only when this screen opens.
const Dial = lazy(() => import('../three/Dial').then((m) => ({ default: m.Dial })));
import { Control } from '../ui/Control';
import { hourDay, hourLabel, reading, type Metric, type Place, type Weather } from '../weather/model';
import { Big, placeName } from './Hero';

export function HourlyView({ weather, place, metric, hour, setHour, settings, color, body }: {
  weather: Weather;
  place: Place;
  metric: Metric;
  hour: number;
  setHour: (hour: number) => void;
  settings: Settings;
  color: string;
  body: string;
}) {
  const hours = weather.hours;
  const at = Math.min(hour, hours.length - 1);
  const current = hours[at] ?? weather;
  const selected = useRef<HTMLButtonElement>(null);

  // Keep the chosen hour in view as the dial turns.
  // Braces matter: new browsers return a promise from scrollIntoView, and React reads a returned value as a cleanup function.
  useEffect(() => {
    selected.current?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [at]);

  return (
    <div className="stage">
      <p className="when">{at === 0 ? 'Now' : hourDay(current.time, settings.hour12)}</p>
      <Big conditions={current} metric={metric} unit={settings.unit} />
      <button className="chip" disabled>
        {placeName(place)}
      </button>
      <ol className="strip" aria-label="Hours">
        {hours.map((h, i) => (
          <li key={h.time}>
            <button ref={i === at ? selected : undefined} aria-current={i === at ? 'true' : undefined} onClick={() => setHour(i)}>
              <span>{i === 0 ? 'Now' : hourLabel(h.time, settings.hour12)}</span>
              <strong>{reading('Temp', h, settings.unit).value}</strong>
              <span className="rain">{Math.round(h.rain)}%</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="controls chrome">
        <Control caption="Hour">
          <Suspense fallback={<div className="dial-wait" />}>
          <Dial
            label="Hour"
            count={Math.max(2, hours.length)}
            value={at}
            valueText={hourDay(current.time, settings.hour12)}
            color={color}
            body={body}
            onTurn={(steps) => setHour(Math.max(0, Math.min(hours.length - 1, at + steps)))}
          />
          </Suspense>
        </Control>
      </div>
    </div>
  );
}
