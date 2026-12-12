const RAD = Math.PI / 180;
const DAY = 86_400_000;

/** How high the sun is above the horizon, in degrees, at a moment (ms since 1970, UTC) and place. */
export function solarAltitude(ms: number, lat: number, lon: number): number {
  const d = ms / DAY + 2440587.5 - 2451545.0;
  const M = (357.5291 + 0.98560028 * d) * RAD;
  const C = (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) * RAD;
  const L = M + C + 102.9372 * RAD + Math.PI;
  const eps = 23.4397 * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(L));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(L), Math.cos(L));
  const H = (280.16 + 360.9856235 * d + lon) * RAD - ra;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(H)) / RAD;
}

/** When the sun passes `degrees` between two moments where it is on opposite sides of it. */
function crossing(from: number, to: number, degrees: number, lat: number, lon: number): number {
  const rising = solarAltitude(to, lat, lon) > solarAltitude(from, lat, lon);
  let lo = from;
  let hi = to;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const above = solarAltitude(mid, lat, lon) > degrees;
    if (above === rising) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** Golden hour is the time when the sun is lower than this above the horizon. */
export const GOLDEN_DEGREES = 6;

export interface SunTimes {
  /** All in ms since 1970. */
  rise: number;
  set: number;
  noon: number;
  /** The morning golden hour runs from sunrise to this. Null if the sun never gets that high. */
  goldenMorningEnd: number | null;
  /** The evening golden hour runs from this to sunset. */
  goldenEveningStart: number | null;
  /** Hours of daylight. */
  daylight: number;
}

/** Local sunrise and sunset (from the forecast) plus golden hour, worked out from where the sun is. */
export function sunTimes(rise: number, set: number, lat: number, lon: number): SunTimes {
  const noon = (rise + set) / 2;
  const high = solarAltitude(noon, lat, lon) > GOLDEN_DEGREES + 0.5;
  return {
    rise,
    set,
    noon,
    goldenMorningEnd: high ? crossing(rise, noon, GOLDEN_DEGREES, lat, lon) : null,
    goldenEveningStart: high ? crossing(noon, set, GOLDEN_DEGREES, lat, lon) : null,
    daylight: (set - rise) / 3_600_000,
  };
}

/** Local wall-clock text ("2026-12-11T17:29") for a moment, given the place's offset from UTC in seconds. */
export const localText = (ms: number, offsetSeconds: number) => new Date(ms + offsetSeconds * 1000).toISOString().slice(0, 16);

/** A moment from a local wall-clock text. */
export const fromLocal = (local: string, offsetSeconds: number) => Date.parse(`${local}:00Z`) - offsetSeconds * 1000;

export const hoursAndMinutes = (hours: number) => `${Math.floor(hours)} h ${String(Math.round((hours % 1) * 60)).padStart(2, '0')} min`;

// --- Moon ---

const SYNODIC = 29.530588853;
/** A known new moon: 2000-01-06 18:14 UTC. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/** 0 = new moon, 0.5 = full, back to 1 = new again. */
export const moonPhase = (ms: number) => {
  const age = (((ms - NEW_MOON) / DAY) % SYNODIC + SYNODIC) % SYNODIC;
  return age / SYNODIC;
};

export const moonLit = (phase: number) => (1 - Math.cos(2 * Math.PI * phase)) / 2;

const NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export const moonName = (phase: number) => NAMES[Math.round(phase * 8) % 8]!;

/** The next time the moon reaches `target` (0 new, 0.5 full) after `ms`. Good to within a day. */
export function nextMoon(ms: number, target: 0 | 0.5): number {
  const ahead = (((target - moonPhase(ms)) % 1) + 1) % 1;
  return ms + ahead * SYNODIC * DAY;
}
