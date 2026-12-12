import { describe, expect, it } from 'vitest';
import { DEFAULT_ALERTS, dueAlerts, inQuiet, morning, parseAlerts, pruneSent, rainSoon, severe, toMinutes, type AlertSettings } from '../src/alerts/rules';
import type { Conditions, Place, Weather } from '../src/weather/model';

const place: Place = { name: 'Orlando', region: 'Florida', lat: 28.54, lon: -81.38 };
const hour = (i: number, over: Partial<Conditions> = {}): Conditions => ({
  time: `2026-12-11T${String(10 + i).padStart(2, '0')}:00`, temp: 20, feels: 20, humidity: 50, wind: 10, windFrom: 0, pressure: 1010, code: 1, isDay: true, uv: 1, rain: 10, ...over,
});
const weather = (hours: Conditions[]): Weather => ({
  ...hours[0]!, offset: 0, hours, days: [{ date: '2026-12-11', code: 2, high: 24.4, low: 14.2, rain: 35, uv: 5 }],
});
const on = (over: Partial<AlertSettings> = {}): AlertSettings => ({ ...DEFAULT_ALERTS, rainSoon: true, severe: true, morning: true, quiet: false, ...over });
const at = (h: number, m = 0) => new Date(2026, 11, 11, h, m);

describe('settings', () => {
  it('starts with everything off and falls back field by field', () => {
    expect(parseAlerts(null)).toEqual(DEFAULT_ALERTS);
    expect(DEFAULT_ALERTS.rainSoon || DEFAULT_ALERTS.severe || DEFAULT_ALERTS.morning).toBe(false);
    expect(parseAlerts({ rainSoon: true, morningAt: '25:99', quietFrom: 7, severe: 'yes' })).toMatchObject({ rainSoon: true, severe: false, morningAt: '07:30', quietFrom: '22:00' });
  });
});

describe('quiet hours', () => {
  const s = on({ quiet: true, quietFrom: '22:00', quietTo: '07:00' });
  it('runs past midnight', () => {
    expect(inQuiet(toMinutes('23:30'), s)).toBe(true);
    expect(inQuiet(toMinutes('03:00'), s)).toBe(true);
    expect(inQuiet(toMinutes('07:00'), s)).toBe(false);
    expect(inQuiet(toMinutes('12:00'), s)).toBe(false);
    expect(inQuiet(toMinutes('21:59'), s)).toBe(false);
  });
  it('works within one day, and is off when switched off or empty', () => {
    expect(inQuiet(toMinutes('13:00'), on({ quiet: true, quietFrom: '12:00', quietTo: '14:00' }))).toBe(true);
    expect(inQuiet(toMinutes('13:00'), on({ quiet: false, quietFrom: '12:00', quietTo: '14:00' }))).toBe(false);
    expect(inQuiet(toMinutes('13:00'), on({ quiet: true, quietFrom: '12:00', quietTo: '12:00' }))).toBe(false);
  });
});

describe('rain soon', () => {
  it('warns when rain turns likely within three hours', () => {
    const a = rainSoon(weather([hour(0), hour(1), hour(2, { rain: 70 }), hour(3)]), place, false);
    expect(a).toMatchObject({ title: 'Rain soon', key: 'rain:28.54,-81.38:2026-12-11T12:00' });
    expect(a!.body).toContain('12');
    expect(a!.body).toContain('70%');
  });
  it('stays quiet when it is already raining or likely this hour', () => {
    expect(rainSoon(weather([hour(0, { rain: 80 }), hour(1, { rain: 90 })]), place, false)).toBeNull();
    expect(rainSoon(weather([hour(0, { code: 63 }), hour(1, { rain: 90 })]), place, false)).toBeNull();
  });
  it('ignores rain further than three hours away or below the threshold', () => {
    expect(rainSoon(weather([hour(0), hour(1), hour(2), hour(3), hour(4, { rain: 90 })]), place, false)).toBeNull();
    expect(rainSoon(weather([hour(0), hour(1, { rain: 59 })]), place, false)).toBeNull();
  });
});

describe('rough weather', () => {
  it('names storms and says it is only a forecast', () => {
    const a = severe(weather([hour(0), hour(1), hour(5, { code: 95 })]), place, true)!;
    expect(a.title).toBe('Thunderstorm expected');
    expect(a.body).toContain('not an official warning');
    expect(a.key).toBe('severe:28.54,-81.38:Thunderstorm:2026-12-11');
  });
  it('catches strong wind and heavy snow, but not ordinary rain', () => {
    expect(severe(weather([hour(0, { wind: 70 })]), place, false)!.title).toBe('Strong wind expected');
    expect(severe(weather([hour(0), hour(2, { code: 75 })]), place, false)!.title).toBe('Heavy snow expected');
    expect(severe(weather([hour(0, { code: 63, rain: 90 })]), place, false)).toBeNull();
  });
  it('only looks twelve hours ahead', () => {
    const hours = Array.from({ length: 14 }, (_, i) => hour(i, i === 13 ? { code: 99 } : {}));
    expect(severe(weather(hours), place, false)).toBeNull();
  });
});

describe('morning summary', () => {
  it('summarises today in the chosen unit', () => {
    const a = morning(weather([hour(0)]), place, 'F', at(7, 30))!;
    expect(a.title).toBe('Today in Orlando');
    expect(a.body).toBe('Partly cloudy. High 76°, low 58°, 35% chance of rain.');
    expect(a.key).toBe('morning:2026-12-11');
    expect(morning(weather([hour(0)]), place, 'C', at(7, 30))!.body).toContain('High 24°');
  });
});

describe('what is due', () => {
  const rainy = weather([hour(0), hour(1, { rain: 80 })]);
  it('sends nothing during quiet hours', () => {
    expect(dueAlerts(on({ quiet: true }), rainy, place, 'C', false, at(23), {})).toEqual([]);
  });
  it('sends the morning summary only from its time until three hours later', () => {
    const s = on({ rainSoon: false, severe: false, morningAt: '07:30' });
    const w = weather([hour(0)]);
    expect(dueAlerts(s, w, place, 'C', false, at(7, 29), {})).toEqual([]);
    expect(dueAlerts(s, w, place, 'C', false, at(7, 30), {})).toHaveLength(1);
    expect(dueAlerts(s, w, place, 'C', false, at(10, 29), {})).toHaveLength(1);
    expect(dueAlerts(s, w, place, 'C', false, at(10, 30), {})).toEqual([]);
  });
  it('does not repeat an alert that was already sent', () => {
    const first = dueAlerts(on({ morning: false, severe: false }), rainy, place, 'C', false, at(12), {});
    expect(first).toHaveLength(1);
    expect(dueAlerts(on({ morning: false, severe: false }), rainy, place, 'C', false, at(12, 30), { [first[0]!.key]: 1 })).toEqual([]);
  });
  it('only sends the kinds that are switched on', () => {
    expect(dueAlerts(on({ rainSoon: false, severe: false, morning: false }), rainy, place, 'C', false, at(12), {})).toEqual([]);
  });
});

describe('sent list', () => {
  it('forgets old entries and bad data', () => {
    const now = 10 * 24 * 3600 * 1000;
    expect(pruneSent({ a: now - 1000, b: now - 4 * 24 * 3600 * 1000, c: 'x' }, now)).toEqual({ a: now - 1000 });
    expect(pruneSent(null, now)).toEqual({});
    expect(pruneSent('nope', now)).toEqual({});
  });
});
