import { useEffect, useState } from 'react';

/** State that survives closing the app. `parse` must cope with anything, including null. */
export function usePersisted<T>(name: string, parse: (raw: unknown) => T) {
  const key = `weather-or-not.${name}`;
  const [value, setValue] = useState<T>(() => {
    try {
      return parse(JSON.parse(localStorage.getItem(key) ?? 'null'));
    } catch {
      return parse(null);
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be blocked; the app still works for this session.
    }
  }, [key, value]);
  return [value, setValue] as const;
}
