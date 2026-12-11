import type { Settings } from '../lib/settings';
import { Digits } from '../ui/Digits';
import { reading, type Metric, type Place } from '../weather/model';
import type { WeatherState } from '../weather/useWeather';

export function Hero({ state, place, metric, unit, retry, choose }: {
  state: WeatherState;
  place: Place | null;
  metric: Metric;
  unit: Settings['unit'];
  retry: () => void;
  choose: () => void;
}) {
  if (!place || state.status === 'none') {
    return (
      <div className="stage">
        <div className="big" style={{ '--length': 4 } as React.CSSProperties}>
          —°
        </div>
        <button className="pill" onClick={choose}>
          Choose a place
        </button>
      </div>
    );
  }
  const weather = 'weather' in state ? state.weather : null;
  if (!weather) {
    return (
      <div className="stage">
        <div className="big" style={{ '--length': 4 } as React.CSSProperties}>
          {state.status === 'error' ? '—°' : '…'}
        </div>
        {state.status === 'error' ? (
          <>
            <p className="sub">Could not load the weather. {state.message}.</p>
            <button className="pill" onClick={retry}>
              Try again
            </button>
          </>
        ) : (
          <p className="sub">Loading…</p>
        )}
      </div>
    );
  }
  const r = reading(metric, weather, unit);
  const stale = state.status === 'error';
  return (
    <div className="stage">
      <div className="big" style={{ '--length': r.value.length + (r.unit.length > 2 ? 3 : r.unit ? 2 : 0) } as React.CSSProperties} role="status" aria-label={`${metric} ${r.value} ${r.unit}`}>
        <Digits text={r.value} />
        {r.unit && <span className="unit">{r.unit}</span>}
      </div>
      <p className="sub">{r.sub}</p>
      <button className="chip" onClick={choose} title="Change place (P)">
        {place.name}
        {place.region && `, ${place.region}`}
      </button>
      {stale && (
        <button className="note" onClick={retry}>
          Out of date. Could not refresh. Try again
        </button>
      )}
    </div>
  );
}
