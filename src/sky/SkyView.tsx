import { clockLabel, type Weather } from '../weather/model';
import { fromLocal, hoursAndMinutes, localText, moonLit, moonName, moonPhase, nextMoon, sunTimes } from './sun';
import { Moon } from './Moon';

const arcPoint = (f: number) => [10 + 180 * f, 92 - 74 * Math.sin(Math.PI * f)] as const;
const curve = (from: number, to: number) => {
  const steps = Math.max(2, Math.round((to - from) * 40));
  return Array.from({ length: steps + 1 }, (_, i) => arcPoint(from + ((to - from) * i) / steps))
    .map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
};

const dateLabel = (ms: number, offset: number) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(ms + offset * 1000));

export function SkyView({ weather, lat, lon, hour12, now = Date.now() }: { weather: Weather; lat: number; lon: number; hour12: boolean; now?: number }) {
  const today = weather.days[0];
  const offset = weather.offset;
  const rise = today?.sunrise ? fromLocal(today.sunrise, offset) : null;
  const set = today?.sunset ? fromLocal(today.sunset, offset) : null;
  const sun = rise !== null && set !== null && set > rise ? sunTimes(rise, set, lat, lon) : null;
  const time = (ms: number | null) => (ms === null ? '—' : clockLabel(localText(ms, offset), hour12));

  const phase = moonPhase(now);
  const f = sun ? (now - sun.rise) / (sun.set - sun.rise) : -1;
  const up = f >= 0 && f <= 1;
  const frac = (ms: number | null) => (sun && ms !== null ? (ms - sun.rise) / (sun.set - sun.rise) : null);
  const gm = frac(sun?.goldenMorningEnd ?? null);
  const ge = frac(sun?.goldenEveningStart ?? null);

  return (
    <main className="sky">
      <section className="sun-card" aria-label="Sun">
        {sun ? (
          <>
            <svg viewBox="0 0 200 110" aria-hidden>
              <line x1="0" y1="92" x2="200" y2="92" className="horizon" />
              <path d={curve(0, 1)} className="path" />
              {gm !== null && <path d={curve(0, gm)} className="golden" />}
              {ge !== null && <path d={curve(ge, 1)} className="golden" />}
              {up && <circle cx={arcPoint(f)[0]} cy={arcPoint(f)[1]} r="7" className="sun-dot" />}
            </svg>
            <p className="sub">{up ? `${time(sun.set)} sunset, in ${hoursAndMinutes(Math.max(0, (sun.set - now) / 3_600_000))}` : now < sun.rise ? 'The sun is not up yet' : 'The sun has set'}</p>
            <dl className="times">
              <div><dt>Sunrise</dt><dd>{time(sun.rise)}</dd></div>
              <div><dt>Golden hour</dt><dd>{sun.goldenMorningEnd === null ? '—' : `until ${time(sun.goldenMorningEnd)}`}</dd></div>
              <div><dt>Solar noon</dt><dd>{time(sun.noon)}</dd></div>
              <div><dt>Golden hour</dt><dd>{sun.goldenEveningStart === null ? '—' : `from ${time(sun.goldenEveningStart)}`}</dd></div>
              <div><dt>Sunset</dt><dd>{time(sun.set)}</dd></div>
              <div><dt>Daylight</dt><dd>{hoursAndMinutes(sun.daylight)}</dd></div>
            </dl>
          </>
        ) : (
          <p className="sub">The sun does not rise or set here today.</p>
        )}
      </section>
      <section className="moon-card" aria-label="Moon">
        <Moon phase={phase} />
        <strong>{moonName(phase)}</strong>
        <span className="sub">{Math.round(moonLit(phase) * 100)}% lit</span>
        <dl className="times">
          <div><dt>Full moon</dt><dd>{dateLabel(nextMoon(now, 0.5), offset)}</dd></div>
          <div><dt>New moon</dt><dd>{dateLabel(nextMoon(now, 0), offset)}</dd></div>
        </dl>
      </section>
    </main>
  );
}
