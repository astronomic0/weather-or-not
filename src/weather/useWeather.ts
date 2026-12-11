import { useEffect, useState } from 'react';
import { fetchWeather } from './api';
import { parseSaved, placeKey, type Place, type Weather } from './model';

const KEY = 'weather-or-not.last';
const REFRESH = 10 * 60 * 1000;

interface Saved {
  /** Which place these numbers are for. */
  key: string;
  weather: Weather;
  /** When the numbers were fetched, in ms. */
  at: number;
}

export type WeatherState =
  | { status: 'none' }
  | { status: 'loading'; saved: Saved | null }
  | { status: 'ready'; saved: Saved }
  | { status: 'error'; saved: Saved | null; message: string };

/** The last good answer for this place, so the app opens with numbers on screen. */
function cached(place: Place | null): Saved | null {
  if (!place) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { key?: unknown; at?: unknown; weather?: unknown } | null;
    const weather = parseSaved(saved?.weather);
    return saved?.key === placeKey(place) && weather && typeof saved.at === 'number' ? { key: saved.key, weather, at: saved.at } : null;
  } catch {
    return null;
  }
}

export function useWeather(place: Place | null) {
  const [state, setState] = useState<WeatherState>(() => (place ? { status: 'loading', saved: cached(place) } : { status: 'none' }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!place) return setState({ status: 'none' });
    const controller = new AbortController();
    const key = placeKey(place);
    // Keep showing the old numbers (marked as such) while the new ones load.
    // Numbers kept from another place are not shown.
    setState((s) => ({ status: 'loading', saved: 'saved' in s && s.saved?.key === key ? s.saved : cached(place) }));
    fetchWeather(place, controller.signal)
      .then((weather) => {
        const saved = { key, weather, at: Date.now() };
        setState({ status: 'ready', saved });
        try {
          localStorage.setItem(KEY, JSON.stringify(saved));
        } catch {
          // Storage may be blocked; the numbers still show.
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : String(error);
        setState((s) => ({ status: 'error', saved: 'saved' in s ? s.saved : null, message }));
      });
    return () => controller.abort();
  }, [place && placeKey(place), attempt]);

  // Fresh numbers every ten minutes, and when the page comes back or the network returns.
  useEffect(() => {
    if (!place) return;
    const refresh = () => document.visibilityState !== 'hidden' && setAttempt((n) => n + 1);
    const timer = setInterval(refresh, REFRESH);
    addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [place && placeKey(place)]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}
