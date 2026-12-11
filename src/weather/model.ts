import type { Settings } from '../lib/settings';

export interface Place {
  name: string;
  /** State or country, to tell apart cities with the same name. */
  region: string;
  lat: number;
  lon: number;
}

/** Current conditions, always in metric units; converted for display. */
export interface Weather {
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
  /** Chance of rain this hour, percent. */
  rain: number;
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Reads Open-Meteo's forecast response. Returns null if anything needed is missing. */
export function parseWeather(json: unknown): Weather | null {
  const j = json as {
    current?: Record<string, unknown>;
    hourly?: { time?: unknown; precipitation_probability?: unknown; uv_index?: unknown };
  };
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

  // The hourly lists are for today; take the hour we are in.
  const times = Array.isArray(j.hourly?.time) ? (j.hourly!.time as unknown[]) : [];
  const at = times.findIndex((t) => typeof t === 'string' && t.slice(0, 13) === (c.time as string).slice(0, 13));
  const hourly = (list: unknown) => (Array.isArray(list) && at >= 0 ? num(list[at]) : null);
  return {
    time: c.time,
    temp: temp!,
    feels: feels!,
    humidity: humidity!,
    wind: wind!,
    windFrom: windFrom!,
    pressure: pressure!,
    code: code!,
    isDay: c.is_day !== 0,
    uv: hourly(j.hourly?.uv_index) ?? 0,
    rain: hourly(j.hourly?.precipitation_probability) ?? 0,
  };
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

export function reading(metric: Metric, w: Weather, unit: Settings['unit']): Reading {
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
