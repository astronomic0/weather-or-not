import type { Settings } from '../lib/settings';
import { describe, toF, weekday, type Day } from '../weather/model';

export function WeekView({ days, unit }: { days: Day[]; unit: Settings['unit'] }) {
  const deg = (c: number) => Math.round(unit === 'F' ? toF(c) : c);
  const low = Math.min(...days.map((d) => d.low));
  const high = Math.max(...days.map((d) => d.high));
  const span = Math.max(1, high - low);
  return (
    <div className="stage">
      <ol className="week" aria-label="Seven days">
        {days.map((d, i) => (
          <li key={d.date}>
            <strong>{i === 0 ? 'Today' : weekday(d.date)}</strong>
            <span className="what">{describe(d.code)}</span>
            <span className="rain">{Math.round(d.rain)}%</span>
            <span className="low">{deg(d.low)}°</span>
            <span className="range" aria-hidden="true">
              <i style={{ left: `${((d.low - low) / span) * 100}%`, right: `${((high - d.high) / span) * 100}%` }} />
            </span>
            <b>{deg(d.high)}°</b>
          </li>
        ))}
      </ol>
    </div>
  );
}
