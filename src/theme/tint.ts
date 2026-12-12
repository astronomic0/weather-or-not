import type { Theme } from './themes';

export type Sky = 'clear' | 'night' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';

/** The colour each kind of weather pulls the theme towards. */
export const TINTS: Record<Sky, string> = {
  clear: '#ffb04a',
  night: '#3b4cc0',
  cloud: '#8a98aa',
  fog: '#a7adb5',
  rain: '#3f7fd6',
  snow: '#9fd8ff',
  storm: '#7a4bd1',
};

/** Groups a WMO weather code (see `describe`) into a kind of sky. */
export function skyFor(code: number, isDay: boolean): Sky {
  if (code <= 1) return isDay ? 'clear' : 'night';
  if (code <= 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  return 'cloud';
}

const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);

/** `amount` (0–1) of `toward` mixed into `hex`. */
export function mix(hex: string, toward: string, amount: number): string {
  return '#' + [1, 3, 5].map((i) => Math.round(channel(hex, i) * (1 - amount) + channel(toward, i) * amount).toString(16).padStart(2, '0')).join('');
}

/** A gentle wash: the numbers keep their colour and stay readable. */
export function tinted(theme: Theme, sky: Sky): Theme {
  const tint = TINTS[sky];
  return { ...theme, bg: mix(theme.bg, tint, 0.16), control: mix(theme.control, tint, 0.12), ocean: mix(theme.ocean, tint, 0.2) };
}
