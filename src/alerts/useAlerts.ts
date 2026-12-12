import { useEffect, useRef } from 'react';
import type { Settings } from '../lib/settings';
import { fetchWeather } from '../weather/api';
import type { Place, Weather } from '../weather/model';
import { placeKey } from '../weather/model';
import { notify } from './notify';
import { anyOn, dueAlerts, pruneSent, type AlertSettings } from './rules';

const SENT = 'weather-or-not.alerts-sent';
const FETCH_EVERY = 15 * 60 * 1000;
const CHECK_EVERY = 30 * 1000;

function readSent(): Record<string, number> {
  try {
    return pruneSent(JSON.parse(localStorage.getItem(SENT) ?? 'null'), Date.now());
  } catch {
    return {};
  }
}

/**
 * Watches the forecast for the current place and shows alerts. It fetches on its own, so it keeps
 * working while the window is hidden, but it stops when the app is quit or the page is closed.
 */
export function useAlerts(place: Place | null, settings: AlertSettings, unit: Settings['unit'], hour12: boolean) {
  const latest = useRef({ settings, unit, hour12 });
  latest.current = { settings, unit, hour12 };
  const on = anyOn(settings);
  const key = place && placeKey(place);

  useEffect(() => {
    if (!place || !on) return;
    let weather: Weather | null = null;
    const controller = new AbortController();

    const check = () => {
      if (!weather) return;
      const { settings: s, unit: u, hour12: h } = latest.current;
      const sent = readSent();
      const due = dueAlerts(s, weather, place, u, h, new Date(), sent);
      for (const alert of due) {
        // Remember it even if showing failed, so a blocked notification is not retried every half minute.
        sent[alert.key] = Date.now();
        notify(alert.title, alert.body);
      }
      if (due.length) {
        try {
          localStorage.setItem(SENT, JSON.stringify(sent));
        } catch {
          // Storage may be blocked; at worst an alert repeats.
        }
      }
    };
    const load = () =>
      fetchWeather(place, controller.signal)
        .then((w) => {
          weather = w;
          check();
        })
        .catch(() => {
          // Offline or the service is down: try again next time.
        });

    void load();
    const fetcher = setInterval(() => void load(), FETCH_EVERY);
    const checker = setInterval(check, CHECK_EVERY);
    addEventListener('online', load);
    return () => {
      controller.abort();
      clearInterval(fetcher);
      clearInterval(checker);
      removeEventListener('online', load);
    };
  }, [key, on]);
}
