import { useEffect, useState } from 'react';
import { fetchWeather } from './api';
import { parseWeather, placeKey, type Place, type Weather } from './model';

const KEY = 'weather-or-not.last';
const REFRESH = 10 * 60 * 1000;

export type WeatherState =
  | { status: 'none' }
  | { status: 'loading'; weather: Weather | null }
  | { status: 'ready'; weather: Weather }
  | { status: 'error'; weather: Weather | null; message: string };

/** The last good answer for this place, so the app opens with numbers on screen. */
function cached(place: Place | null): Weather | null {
  if (!place) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { key?: unknown; weather?: unknown } | null;
    if (saved?.key !== placeKey(place)) return null;
    // Saved copies are rebuilt as a response so they pass the same checks.
    const w = saved.weather as Weather;
    return parseWeather({
      current: {
        time: w.time, temperature_2m: w.temp, apparent_temperature: w.feels, relative_humidity_2m: w.humidity,
        wind_speed_10m: w.wind, wind_direction_10m: w.windFrom, pressure_msl: w.pressure, weather_code: w.code, is_day: w.isDay ? 1 : 0,
      },
      hourly: { time: [w.time], uv_index: [w.uv], precipitation_probability: [w.rain] },
    });
  } catch {
    return null;
  }
}

export function useWeather(place: Place | null) {
  const [state, setState] = useState<WeatherState>(() => (place ? { status: 'loading', weather: cached(place) } : { status: 'none' }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!place) return setState({ status: 'none' });
    const controller = new AbortController();
    // Keep showing the old numbers (marked as such) while the new ones load.
    setState((s) => ({ status: 'loading', weather: 'weather' in s ? s.weather : cached(place) }));
    fetchWeather(place, controller.signal)
      .then((weather) => {
        setState({ status: 'ready', weather });
        try {
          localStorage.setItem(KEY, JSON.stringify({ key: placeKey(place), weather }));
        } catch {
          // Storage may be blocked; the numbers still show.
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState((s) => ({ status: 'error', weather: 'weather' in s ? s.weather : null, message: error instanceof Error ? error.message : String(error) }));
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
