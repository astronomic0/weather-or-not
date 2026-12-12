import type { Settings } from '../lib/settings';

export interface Place {
  name: string;
  /** State or country, to tell apart cities with the same name. */
  region: string;
  lat: number;
  lon: number;
}

/** Conditions at one moment, always in metric units; converted for display. */
export interface Conditions {
  /** Local time at the place, e.g. 2026-12-11T17:45. */
  time: string;
  temp: number;
  feels: number;
  humidity: number;
  /** km/h */
  wind: number;
  windFrom: number;
  /** hPa */
  pressure: number;
  code: number;
  isDay: boolean;
  uv: number;
  /** Chance of rain, percent. */
  rain: number;
}

export interface Day {
  /** Local date, e.g. 2026-12-11. */
  date: string;
  code: number;
  high: number;
  low: number;
  rain: number;
  uv: number;
  /** Local sunrise and sunset, e.g. 2026-12-11T07:07. Missing where the sun does not rise or set. */
  sunrise?: string;
  sunset?: string;
}

export interface Weather extends Conditions {
  /** The place's offset from UTC, in seconds. */
  offset: number;
  /** The next 48 hours, starting with the current hour. */
  hours: Conditions[];
  /** Today and the next six days. */
  days: Day[];
}

export const HOURS_SHOWN = 48;

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const list = (table: Record<string, unknown> | undefined, key: string, i: number) => {
  const values = table?.[key];
  return Array.isArray(values) ? num(values[i]) : null;
};

/** One hour out of Open-Meteo's hourly table, or null if a number is missing. */
function hourAt(table: Record<string, unknown>, i: number): Conditions | null {
  const time = Array.isArray(table.time) ? table.time[i] : undefined;
  const need = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'wind_speed_10m', 'wind_direction_10m', 'pressure_msl', 'weather_code'].map((k) =>
    list(table, k, i),
  );
  if (typeof time !== 'string' || need.some((v) => v === null)) return null;
  const [temp, feels, humidity, wind, windFrom, pressure, code] = need as number[];
  return {
    time, temp: temp!, feels: feels!, humidity: humidity!, wind: wind!, windFrom: windFrom!, pressure: pressure!, code: code!,
    isDay: list(table, 'is_day', i) !== 0,
    uv: list(table, 'uv_index', i) ?? 0,
    rain: list(table, 'precipitation_probability', i) ?? 0,
  };
}

/** Reads Open-Meteo's forecast response. Returns null if anything needed is missing. */
export function parseWeather(json: unknown): Weather | null {
  const j = json as { current?: Record<string, unknown>; hourly?: Record<string, unknown>; daily?: Record<string, unknown> };
  const c = j?.current;
  if (!c || typeof c.time !== 'string') return null;
  const temp = num(c.temperature_2m);
  const feels = num(c.apparent_temperature);
  const humidity = num(c.relative_humidity_2m);
  const wind = num(c.wind_speed_10m);
  const windFrom = num(c.wind_direction_10m);
  const pressure = num(c.pressure_msl);
  const code = num(c.weather_code);
  if ([temp, feels, humidity, wind, windFrom, pressure, code].some((v) => v === null)) return null;

  // The hourly table starts at midnight today; find the hour we are in.
  const times = Array.isArray(j.hourly?.time) ? (j.hourly!.time as unknown[]) : [];
  const at = times.findIndex((t) => typeof t === 'string' && t.slice(0, 13) === (c.time as string).slice(0, 13));
  const hours: Conditions[] = [];
  if (at >= 0 && j.hourly) {
    for (let i = at; i < Math.min(times.length, at + HOURS_SHOWN); i++) {
      const h = hourAt(j.hourly, i);
      if (h) hours.push(h);
    }
  }

  const days: Day[] = [];
  const dates = Array.isArray(j.daily?.time) ? (j.daily!.time as unknown[]) : [];
  dates.forEach((date, i) => {
    const code = list(j.daily, 'weather_code', i);
    const high = list(j.daily, 'temperature_2m_max', i);
    const low = list(j.daily, 'temperature_2m_min', i);
    if (typeof date !== 'string' || code === null || high === null || low === null) return;
    const text = (key: string) => {
      const v = (j.daily?.[key] as unknown[] | undefined)?.[i];
      return typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) ? v : undefined;
    };
    days.push({ date, code, high, low, rain: list(j.daily, 'precipitation_probability_max', i) ?? 0, uv: list(j.daily, 'uv_index_max', i) ?? 0, sunrise: text('sunrise'), sunset: text('sunset') });
  });

  return {
    time: c.time, temp: temp!, feels: feels!, humidity: humidity!, wind: wind!, windFrom: windFrom!, pressure: pressure!, code: code!,
    isDay: c.is_day !== 0,
    uv: list(j.hourly, 'uv_index', at) ?? 0,
    rain: list(j.hourly, 'precipitation_probability', at) ?? 0,
    hours,
    days,
    offset: num((json as { utc_offset_seconds?: unknown }).utc_offset_seconds) ?? 0,
  };
}

const isConditions = (x: unknown): x is Conditions => {
  const c = x as Record<string, unknown> | null;
  return !!c && typeof c.time === 'string' && typeof c.isDay === 'boolean' &&
    ['temp', 'feels', 'humidity', 'wind', 'windFrom', 'pressure', 'code', 'uv', 'rain'].every((k) => num(c[k]) !== null);
};
const isDay = (x: unknown): x is Day => {
  const d = x as Record<string, unknown> | null;
  return !!d && typeof d.date === 'string' && ['code', 'high', 'low', 'rain', 'uv'].every((k) => num(d[k]) !== null);
};

/** A copy saved on this device: checked again, since it may be old or damaged. */
export function parseSaved(raw: unknown): Weather | null {
  const w = raw as Weather | null;
  // Copies saved before sun times existed have no offset and are dropped; the next fetch replaces them.
  if (!isConditions(w) || typeof (w as { offset?: unknown }).offset !== 'number' || !Array.isArray(w.hours) || !Array.isArray(w.days)) return null;
  return w.hours.every(isConditions) && w.days.every(isDay) ? w : null;
}

/** Reads Open-Meteo's city search response. */
export function parsePlaces(json: unknown): Place[] {
  const results = (json as { results?: unknown })?.results;
  if (!Array.isArray(results)) return [];
  return results.flatMap((r): Place[] => {
    const lat = num(r?.latitude);
    const lon = num(r?.longitude);
    if (typeof r?.name !== 'string' || lat === null || lon === null) return [];
    const region = [r.admin1, r.country].filter((x): x is string => typeof x === 'string' && x !== r.name).join(', ');
    return [{ name: r.name, region, lat, lon }];
  });
}

/** A saved place can come from anywhere, so check it. */
export function parsePlace(raw: unknown): Place | null {
  const p = raw as Partial<Place> | null;
  if (typeof p?.name !== 'string' || typeof p.region !== 'string') return null;
  if (num(p.lat) === null || num(p.lon) === null || Math.abs(p.lat!) > 90 || Math.abs(p.lon!) > 180) return null;
  return { name: p.name, region: p.region, lat: p.lat!, lon: p.lon! };
}

export const placeKey = (p: Place) => `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`;

export const toF = (c: number) => (c * 9) / 5 + 32;
export const toMph = (kmh: number) => kmh / 1.609344;
export const toInHg = (hPa: number) => hPa * 0.0295299830714;

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
/** The direction the wind blows from, as a compass point. */
export const compass = (degrees: number) => COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;

/** WMO weather codes, as Open-Meteo reports them. */
export function describe(code: number, isDay = true): string {
  if (code === 0) return isDay ? 'Sunny' : 'Clear';
  if (code === 1) return isDay ? 'Mostly sunny' : 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code === 61 || code === 80) return 'Light rain';
  if (code === 63 || code === 81) return 'Rain';
  if (code === 65 || code === 82) return 'Heavy rain';
  if (code === 66 || code === 67) return 'Freezing rain';
  if (code === 71 || code === 85) return 'Light snow';
  if (code === 73) return 'Snow';
  if (code === 75 || code === 86) return 'Heavy snow';
  if (code === 77) return 'Snow grains';
  if (code === 95) return 'Thunderstorm';
  if (code === 96 || code === 99) return 'Thunderstorm with hail';
  return 'Unknown';
}

export function uvLevel(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

export interface Reading {
  /** The giant text. */
  value: string;
  /** Shown small and in the accent colour after the value. */
  unit: string;
  /** The line underneath. */
  sub: string;
}

export const METRICS = ['Temp', 'Feels like', 'Wind', 'Humidity', 'UV', 'Rain', 'Pressure'] as const;
export type Metric = (typeof METRICS)[number];

export function reading(metric: Metric, w: Conditions, unit: Settings['unit']): Reading {
  const f = unit === 'F';
  const deg = (c: number) => String(Math.round(f ? toF(c) : c));
  switch (metric) {
    case 'Temp':
      return { value: `${deg(w.temp)}°`, unit, sub: describe(w.code, w.isDay) };
    case 'Feels like':
      return { value: `${deg(w.feels)}°`, unit, sub: `Actual ${deg(w.temp)}°` };
    case 'Wind':
      return { value: String(Math.round(f ? toMph(w.wind) : w.wind)), unit: f ? 'mph' : 'km/h', sub: `From the ${compass(w.windFrom)}` };
    case 'Humidity':
      return { value: String(Math.round(w.humidity)), unit: '%', sub: 'Relative humidity' };
    case 'UV':
      return { value: String(Math.round(w.uv)), unit: '', sub: uvLevel(w.uv) };
    case 'Rain':
      return { value: String(Math.round(w.rain)), unit: '%', sub: 'Chance of rain this hour' };
    case 'Pressure':
      return { value: f ? toInHg(w.pressure).toFixed(2) : String(Math.round(w.pressure)), unit: f ? 'inHg' : 'hPa', sub: 'At sea level' };
  }
}

/** How long ago something happened, in plain words. */
export function ago(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** A wall-clock time at the place, as a Date whose UTC fields are those numbers (format it with timeZone 'UTC'). */
export function wall(local: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(local);
  return m ? new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +(m[4] ?? 0), +(m[5] ?? 0))) : new Date(NaN);
}

const format = (local: string, options: Intl.DateTimeFormatOptions) => {
  const date = wall(local);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { ...options, timeZone: 'UTC' });
};
export const hourLabel = (local: string, hour12: boolean) => format(local, { hour: 'numeric', hour12 });
export const weekday = (local: string) => format(local, { weekday: 'short' });
export const hourDay = (local: string, hour12: boolean) => format(local, { weekday: 'short', hour: 'numeric', hour12 });

export const MAX_PLACES = 12;

export const samePlace = (a: Place, b: Place) => placeKey(a) === placeKey(b);

/** Saved places can come from anywhere, so every one is checked. Duplicates and extras are dropped. */
export function parsePlaceList(raw: unknown): Place[] {
  const out: Place[] = [];
  for (const item of Array.isArray(raw) ? raw : []) {
    const p = parsePlace(item);
    if (p && !out.some((q) => samePlace(p, q)) && out.length < MAX_PLACES) out.push(p);
  }
  return out;
}

/** A short look at one place, for the grid, list and globe. */
export interface Overview {
  /** Local time at the place. */
  time: string;
  temp: number;
  code: number;
  isDay: boolean;
  high: number;
  low: number;
}

/** Reads a forecast response for several places at once. One answer per place, null where it is unusable. */
export function parseOverviews(json: unknown, count: number): (Overview | null)[] {
  // Open-Meteo answers a single place with an object and several with a list.
  const answers = Array.isArray(json) ? json : [json];
  return Array.from({ length: count }, (_, i) => {
    const a = answers[i] as { current?: Record<string, unknown>; daily?: Record<string, unknown> } | undefined;
    const temp = num(a?.current?.temperature_2m);
    const code = num(a?.current?.weather_code);
    const high = list(a?.daily, 'temperature_2m_max', 0);
    const low = list(a?.daily, 'temperature_2m_min', 0);
    if (typeof a?.current?.time !== 'string' || temp === null || code === null || high === null || low === null) return null;
    return { time: a.current.time, temp, code, isDay: a.current.is_day !== 0, high, low };
  });
}

/** "5:45 PM" or "17:45". */
export const clockLabel = (local: string, hour12: boolean) => format(local, { hour: 'numeric', minute: '2-digit', hour12 });
