import { useEffect } from 'react';
import type { Settings } from './lib/settings';
import { describe, toF, type Place, type Weather } from './weather/model';

const MINUS = '−';

/** Mirrors the current temperature into the Mac menu bar. */
export function menuBarState(weather: Weather | null, place: Place | null, unit: Settings['unit'], on: boolean) {
  if (!weather || !place || !on) return { title: '', lines: [] as string[] };
  const deg = (c: number) => `${Math.round(unit === 'F' ? toF(c) : c)}°`.replace('-', MINUS);
  const today = weather.days[0];
  return {
    title: deg(weather.temp),
    lines: [
      place.name,
      `${describe(weather.code, weather.isDay)}, feels like ${deg(weather.feels)}`,
      ...(today ? [`High ${deg(today.high)}, low ${deg(today.low)}`] : []),
    ],
  };
}

export function useMenuBar(weather: Weather | null, place: Place | null, unit: Settings['unit'], on: boolean) {
  const { title, lines } = menuBarState(weather, place, unit, on);
  const key = title + '|' + lines.join('|');
  useEffect(() => {
    window.desktop?.setTray({ title, lines });
  }, [key]);
}
