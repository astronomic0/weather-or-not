import { useEffect, useState } from 'react';
import { parseAir, AIR_FIELDS, type Air } from './model';
import type { Place } from '../weather/model';

const URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REFRESH = 30 * 60 * 1000;

export type AirState = { status: 'loading' } | { status: 'ready'; air: Air } | { status: 'error' };

export async function fetchAir(place: Place, signal?: AbortSignal): Promise<Air> {
  const params = new URLSearchParams({ latitude: String(place.lat), longitude: String(place.lon), current: AIR_FIELDS, timezone: 'auto' });
  const response = await fetch(`${URL}?${params}`, { signal });
  if (!response.ok) throw new Error(`The air quality service answered ${response.status}`);
  const air = parseAir(await response.json());
  if (!air) throw new Error('The air quality service sent something unexpected');
  return air;
}

/** Air quality and pollen for a place. Only fetched while `active`, since only the Air screen shows it. */
export function useAir(place: Place | null, active: boolean) {
  const [state, setState] = useState<AirState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const key = place ? `${place.lat},${place.lon}` : '';

  useEffect(() => {
    if (!active || !place) return;
    const controller = new AbortController();
    setState((s) => (s.status === 'ready' ? s : { status: 'loading' }));
    fetchAir(place, controller.signal)
      .then((air) => setState({ status: 'ready', air }))
      .catch(() => !controller.signal.aborted && setState((s) => (s.status === 'ready' ? s : { status: 'error' })));
    return () => controller.abort();
  }, [active, key, attempt]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => document.visibilityState !== 'hidden' && setAttempt((n) => n + 1), REFRESH);
    return () => clearInterval(timer);
  }, [active]);

  return { state, retry: () => { setState({ status: 'loading' }); setAttempt((n) => n + 1); } };
}
