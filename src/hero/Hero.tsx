import type { Settings } from '../lib/settings';
import { Digits } from '../ui/Digits';
import { ago, reading, type Conditions, type Metric, type Place } from '../weather/model';
import type { WeatherState } from '../weather/useWeather';

/** The giant number with its unit and a line underneath. */
export function Big({ conditions, metric, unit, sub }: { conditions: Conditions; metric: Metric; unit: Settings['unit']; sub?: string }) {
  const r = reading(metric, conditions, unit);
  return (
    <>
      <div className="big" style={{ '--length': r.value.length + (r.unit.length > 2 ? 3 : r.unit ? 2 : 0) } as React.CSSProperties} role="status" aria-label={`${metric} ${r.value} ${r.unit}`}>
        <Digits text={r.value} />
        {r.unit && <span className="unit">{r.unit}</span>}
      </div>
      <p className="sub">{sub ?? r.sub}</p>
    </>
  );
}

export const placeName = (p: Place) => (p.region ? `${p.name}, ${p.region}` : p.name);

export function Hero({ state, place, metric, unit, retry, choose, showPlaces }: {
  state: WeatherState;
  place: Place | null;
  metric: Metric;
  unit: Settings['unit'];
  retry: () => void;
  choose: () => void;
  showPlaces: () => void;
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
  const saved = state.saved;
  if (!saved) {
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
  return (
    <div className="stage">
      <Big conditions={saved.weather} metric={metric} unit={unit} />
      <button className="chip" onClick={showPlaces} title="Your places (P)">
        {placeName(place)}
      </button>
      {state.status === 'error' && (
        <button className="note" onClick={retry}>
          Out of date, updated {ago(Date.now() - saved.at)}. Try again
        </button>
      )}
    </div>
  );
}
