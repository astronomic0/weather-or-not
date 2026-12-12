import type { Settings } from '../lib/settings';
import { describe, hourLabel, placeKey, toF, type Place, type Weather } from '../weather/model';

export interface AlertSettings {
  rainSoon: boolean;
  severe: boolean;
  morning: boolean;
  /** Device time, "HH:MM". */
  morningAt: string;
  quiet: boolean;
  quietFrom: string;
  quietTo: string;
}

export const DEFAULT_ALERTS: AlertSettings = {
  rainSoon: false,
  severe: false,
  morning: false,
  morningAt: '07:30',
  quiet: true,
  quietFrom: '22:00',
  quietTo: '07:00',
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Saved settings can be old or damaged, so each field is checked on its own. */
export function parseAlerts(raw: unknown): AlertSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const time = (v: unknown, d: string) => (typeof v === 'string' && TIME.test(v) ? v : d);
  return {
    rainSoon: bool(r.rainSoon, DEFAULT_ALERTS.rainSoon),
    severe: bool(r.severe, DEFAULT_ALERTS.severe),
    morning: bool(r.morning, DEFAULT_ALERTS.morning),
    morningAt: time(r.morningAt, DEFAULT_ALERTS.morningAt),
    quiet: bool(r.quiet, DEFAULT_ALERTS.quiet),
    quietFrom: time(r.quietFrom, DEFAULT_ALERTS.quietFrom),
    quietTo: time(r.quietTo, DEFAULT_ALERTS.quietTo),
  };
}

export const anyOn = (s: AlertSettings) => s.rainSoon || s.severe || s.morning;

/** "07:30" as minutes since midnight. */
export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Whether a time of day falls in the quiet hours, which may run past midnight. */
export function inQuiet(minutes: number, s: AlertSettings): boolean {
  if (!s.quiet) return false;
  const from = toMinutes(s.quietFrom);
  const to = toMinutes(s.quietTo);
  if (from === to) return false;
  return from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
}

export interface Alert {
  /** Stays the same for the same event, so it is only shown once. */
  key: string;
  title: string;
  body: string;
}

const RAIN_CODES = (code: number) => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
const RAIN_CHANCE = 60;

/** Rain that is not here yet but likely within the next three hours. */
export function rainSoon(w: Weather, place: Place, hour12: boolean): Alert | null {
  const [now, ...later] = w.hours;
  if (!now || now.rain >= RAIN_CHANCE || RAIN_CODES(now.code)) return null; // Already raining, or about to be.
  const next = later.slice(0, 3).find((h) => h.rain >= RAIN_CHANCE);
  if (!next) return null;
  return {
    key: `rain:${placeKey(place)}:${next.time}`,
    title: 'Rain soon',
    body: `Rain is likely around ${hourLabel(next.time, hour12)} in ${place.name} (${Math.round(next.rain)}% chance).`,
  };
}

const WIND_KMH = 60;

function severity(code: number, wind: number): string | null {
  if (code === 95 || code === 96 || code === 99) return 'Thunderstorm';
  if (code === 65 || code === 82) return 'Heavy rain';
  if (code === 75 || code === 86) return 'Heavy snow';
  if (code === 66 || code === 67) return 'Freezing rain';
  if (wind >= WIND_KMH) return 'Strong wind';
  return null;
}

/** Rough weather coming in the next twelve hours. A forecast, not an official warning. */
export function severe(w: Weather, place: Place, hour12: boolean): Alert | null {
  for (const h of w.hours.slice(0, 12)) {
    const kind = severity(h.code, h.wind);
    if (!kind) continue;
    return {
      key: `severe:${placeKey(place)}:${kind}:${h.time.slice(0, 10)}`,
      title: `${kind} expected`,
      body: `${kind} is forecast ${h === w.hours[0] ? 'now' : `around ${hourLabel(h.time, hour12)}`} in ${place.name}. This is a forecast, not an official warning.`,
    };
  }
  return null;
}

const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today's outlook, once a day. */
export function morning(w: Weather, place: Place, unit: Settings['unit'], now: Date): Alert | null {
  const day = w.days[0];
  if (!day) return null;
  const deg = (c: number) => `${Math.round(unit === 'F' ? toF(c) : c)}°`;
  return {
    key: `morning:${dateKey(now)}`,
    title: `Today in ${place.name}`,
    body: `${describe(day.code)}. High ${deg(day.high)}, low ${deg(day.low)}, ${Math.round(day.rain)}% chance of rain.`,
  };
}

/** How long after its time the morning summary is still worth sending. */
export const MORNING_WINDOW = 3 * 60;

/** The alerts that should be shown right now, leaving out quiet hours and anything already sent. */
export function dueAlerts(s: AlertSettings, w: Weather, place: Place, unit: Settings['unit'], hour12: boolean, now: Date, sent: Record<string, number>): Alert[] {
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (inQuiet(minutes, s)) return [];
  const found: (Alert | null)[] = [];
  if (s.rainSoon) found.push(rainSoon(w, place, hour12));
  if (s.severe) found.push(severe(w, place, hour12));
  if (s.morning) {
    const at = toMinutes(s.morningAt);
    if (minutes >= at && minutes < at + MORNING_WINDOW) found.push(morning(w, place, unit, now));
  }
  return found.filter((a): a is Alert => a !== null && !(a.key in sent));
}

const DAY = 24 * 60 * 60 * 1000;

/** Forgets alerts sent more than three days ago, and anything malformed. */
export function pruneSent(raw: unknown, now: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [key, at] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof at === 'number' && now - at < 3 * DAY) out[key] = at;
    }
  }
  return out;
}
