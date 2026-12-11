import { useEffect, useState } from 'react';
import { fetchOverviews } from './api';
import { placeKey, type Overview, type Place } from './model';

const REFRESH = 10 * 60 * 1000;

/** A short look at every saved place. Only fetched while `active`, since only the Places screen shows it. */
export function useOverviews(places: Place[], active: boolean) {
  const [byKey, setByKey] = useState<Record<string, Overview>>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const keys = places.map(placeKey).join(';');

  useEffect(() => {
    if (!active || places.length === 0) return;
    const controller = new AbortController();
    fetchOverviews(places, controller.signal)
      .then((list) => {
        setFailed(false);
        // A place that could not be read keeps its last numbers.
        setByKey((old) => Object.fromEntries(places.flatMap((p, i) => (list[i] ?? old[placeKey(p)] ? [[placeKey(p), list[i] ?? old[placeKey(p)]!]] : []))));
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [active, keys, attempt]);

  useEffect(() => {
    if (!active) return;
    const refresh = () => document.visibilityState !== 'hidden' && setAttempt((n) => n + 1);
    const timer = setInterval(refresh, REFRESH);
    addEventListener('online', refresh);
    return () => {
      clearInterval(timer);
      removeEventListener('online', refresh);
    };
  }, [active]);

  return { byKey, failed, retry: () => setAttempt((n) => n + 1) };
}
