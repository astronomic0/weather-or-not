import type { Settings } from '../lib/settings';
import { uvLevel, type Place } from '../weather/model';
import { AQI_MAX, aqiLevel, pollenLevel, worstPollen } from './model';
import { Gauge, type Band } from './Gauge';
import type { AirState } from './useAir';

const AQI_BANDS: Band[] = [
  { to: 50, color: '#2fbf71' },
  { to: 100, color: '#f2c94c' },
  { to: 150, color: '#f2994a' },
  { to: 200, color: '#eb5757' },
  { to: 300, color: '#9b51e0' },
];
const UV_BANDS: Band[] = [
  { to: 3, color: '#2fbf71' },
  { to: 6, color: '#f2c94c' },
  { to: 8, color: '#f2994a' },
  { to: 11, color: '#eb5757' },
  { to: 12, color: '#9b51e0' },
];
const POLLEN_BANDS: Band[] = [
  { to: 20, color: '#2fbf71' },
  { to: 80, color: '#f2c94c' },
  { to: 200, color: '#f2994a' },
  { to: 400, color: '#eb5757' },
];

export function AirView({ state, retry, uv, place }: { state: AirState; retry: () => void; uv: number | null; place: Place; unit?: Settings['unit'] }) {
  const air = state.status === 'ready' ? state.air : null;
  const pollen = air ? worstPollen(air.pollen) : null;
  const uvValue = uv === null ? null : Math.round(uv);
  return (
    <main className="air">
      <div className="gauges">
        <Gauge
          title="Air quality"
          value={air ? air.aqi : null}
          max={AQI_MAX}
          bands={AQI_BANDS}
          text={air ? String(Math.round(air.aqi)) : state.status === 'error' ? '—' : '…'}
          sub={air ? aqiLevel(air.aqi) : state.status === 'error' ? 'Could not load' : 'Loading…'}
        />
        <Gauge title="UV index" value={uvValue} max={12} bands={UV_BANDS} text={uvValue === null ? '—' : String(uvValue)} sub={uv === null ? 'No forecast yet' : uvLevel(uv)} />
        <Gauge
          title="Pollen"
          value={pollen ? pollen.value : null}
          max={400}
          bands={POLLEN_BANDS}
          text={pollen ? String(Math.round(pollen.value)) : '—'}
          sub={pollen ? `${pollenLevel(pollen.value)} · ${pollen.name}` : air ? 'No data here' : '…'}
        />
      </div>
      {air && (
        <dl className="air-details">
          {air.pm25 !== null && (
            <div>
              <dt>PM2.5</dt>
              <dd>{air.pm25.toFixed(1)} µg/m³</dd>
            </div>
          )}
          {air.pm10 !== null && (
            <div>
              <dt>PM10</dt>
              <dd>{air.pm10.toFixed(1)} µg/m³</dd>
            </div>
          )}
          {air.ozone !== null && (
            <div>
              <dt>Ozone</dt>
              <dd>{Math.round(air.ozone)} µg/m³</dd>
            </div>
          )}
          {air.pollen.map((p) => (
            <div key={p.name}>
              <dt>{p.name} pollen</dt>
              <dd>
                {Math.round(p.value)} grains/m³ · {pollenLevel(p.value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="sub">
        {state.status === 'error' ? (
          <>
            Could not load air quality for {place.name}. <button className="note" onClick={retry}>Try again</button>
          </>
        ) : air && air.pollen.length === 0 ? (
          'Pollen data only covers Europe, so there is none for this place.'
        ) : (
          'Air quality uses the US index. Pollen is from a forecast model, not a count.'
        )}
      </p>
    </main>
  );
}
