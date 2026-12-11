import { useCallback, useEffect, useState } from 'react';
import { DEFAULTS, parseSettings, type Settings } from './settings';

const KEY = 'weather-or-not.settings';

function initial(): Settings {
  // Fahrenheit where the locale is the US, Liberia or Myanmar; Celsius elsewhere.
  const region = new Intl.Locale(navigator.language).maximize().region;
  const unit = region && ['US', 'LR', 'MM'].includes(region) ? 'F' : 'C';
  const hour12 = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 ?? true;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked in private browsing.
  }
  return parseSettings(raw, { ...DEFAULTS, unit, hour12 });
}

export function useSettings() {
  const [settings, setSettings] = useState(initial);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Not being able to save is not worth breaking the app over.
    }
  }, [settings]);
  const update = useCallback((change: (s: Settings) => Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...change(s) }));
  }, []);
  return [settings, update] as const;
}
