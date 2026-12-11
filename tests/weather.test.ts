import { describe, expect, it } from 'vitest';
import { compass, describe as describeCode, parsePlace, parsePlaces, parseWeather, reading, toF, uvLevel } from '../src/weather/model';

const response = {
  current: {
    time: '2026-12-11T17:45', temperature_2m: 21.4, apparent_temperature: 19.9, relative_humidity_2m: 63, is_day: 1,
    weather_code: 2, pressure_msl: 1013.4, wind_speed_10m: 14.2, wind_direction_10m: 315,
  },
  hourly: {
    time: ['2026-12-11T16:00', '2026-12-11T17:00', '2026-12-11T18:00'],
    precipitation_probability: [10, 35, 60],
    uv_index: [2, 4.4, 1],
  },
};

describe('parseWeather', () => {
  it('reads the current hour out of the hourly lists', () => {
    expect(parseWeather(response)).toMatchObject({ temp: 21.4, feels: 19.9, humidity: 63, wind: 14.2, windFrom: 315, uv: 4.4, rain: 35, isDay: true });
  });
  it('rejects a response with a missing number', () => {
    expect(parseWeather({ current: { ...response.current, temperature_2m: null }, hourly: response.hourly })).toBeNull();
    expect(parseWeather(null)).toBeNull();
    expect(parseWeather({})).toBeNull();
  });
  it('falls back to zero when the hour is missing', () => {
    expect(parseWeather({ current: response.current })).toMatchObject({ uv: 0, rain: 0 });
  });
});

describe('places', () => {
  it('reads search results and skips broken ones', () => {
    const places = parsePlaces({ results: [{ name: 'Paris', admin1: 'Île-de-France', country: 'France', latitude: 48.85, longitude: 2.35 }, { name: 'Broken' }, null] });
    expect(places).toEqual([{ name: 'Paris', region: 'Île-de-France, France', lat: 48.85, lon: 2.35 }]);
  });
  it('handles no results', () => {
    expect(parsePlaces({})).toEqual([]);
  });
  it('checks a saved place', () => {
    expect(parsePlace({ name: 'X', region: '', lat: 91, lon: 0 })).toBeNull();
    expect(parsePlace({ name: 'X', region: '', lat: 10, lon: 20 })).not.toBeNull();
    expect(parsePlace('nope')).toBeNull();
  });
});

describe('display', () => {
  const w = parseWeather(response)!;
  it('converts units', () => {
    expect(toF(0)).toBe(32);
    expect(reading('Temp', w, 'C')).toMatchObject({ value: '21°', unit: 'C', sub: 'Partly cloudy' });
    expect(reading('Temp', w, 'F')).toMatchObject({ value: '71°', unit: 'F' });
    expect(reading('Wind', w, 'F')).toMatchObject({ value: '9', unit: 'mph', sub: 'From the NW' });
    expect(reading('Pressure', w, 'F').value).toBe('29.93');
    expect(reading('Rain', w, 'C').value).toBe('35');
  });
  it('names compass points, conditions and UV levels', () => {
    expect(compass(0)).toBe('N');
    expect(compass(359)).toBe('N');
    expect(compass(225)).toBe('SW');
    expect(describeCode(0, false)).toBe('Clear');
    expect(describeCode(95)).toBe('Thunderstorm');
    expect(uvLevel(7)).toBe('High');
  });
});

import { ago, HOURS_SHOWN, hourLabel, parseSaved, wall, weekday } from '../src/weather/model';

const hourly = (times: string[]) => ({
  time: times,
  temperature_2m: times.map((_, i) => 20 + i),
  apparent_temperature: times.map((_, i) => 19 + i),
  relative_humidity_2m: times.map(() => 50),
  precipitation_probability: times.map((_, i) => i * 10),
  weather_code: times.map(() => 3),
  pressure_msl: times.map(() => 1010),
  wind_speed_10m: times.map(() => 10),
  wind_direction_10m: times.map(() => 90),
  uv_index: times.map(() => 1),
  is_day: times.map(() => 1),
});

describe('forecast', () => {
  const times = Array.from({ length: 72 }, (_, i) => `2026-12-${11 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`);
  const full = {
    current: { ...response.current, time: '2026-12-11T05:30' },
    hourly: hourly(times),
    daily: {
      time: ['2026-12-11', '2026-12-12', 'bad'],
      weather_code: [1, 61, 1],
      temperature_2m_max: [24, 18, 10],
      temperature_2m_min: [14, 9, null],
      precipitation_probability_max: [10, 80, 0],
      uv_index_max: [5, 2, 0],
    },
  };
  it('starts the hours at the current hour and stops at 48', () => {
    const w = parseWeather(full)!;
    expect(w.hours).toHaveLength(HOURS_SHOWN);
    expect(w.hours[0]).toMatchObject({ time: '2026-12-11T05:00', temp: 25 });
    expect(w.rain).toBe(50);
  });
  it('reads days and drops a broken one', () => {
    const w = parseWeather(full)!;
    expect(w.days).toEqual([
      { date: '2026-12-11', code: 1, high: 24, low: 14, rain: 10, uv: 5 },
      { date: '2026-12-12', code: 61, high: 18, low: 9, rain: 80, uv: 2 },
    ]);
  });
  it('skips an hour with a missing number', () => {
    const broken = hourly(times);
    broken.temperature_2m[6] = null as unknown as number;
    expect(parseWeather({ ...full, hourly: broken })!.hours).toHaveLength(HOURS_SHOWN - 1);
  });
  it('accepts its own saved copy and rejects damaged ones', () => {
    const w = parseWeather(full)!;
    expect(parseSaved(JSON.parse(JSON.stringify(w)))).toEqual(w);
    expect(parseSaved({ ...w, hours: [{ time: 'x' }] })).toBeNull();
    expect(parseSaved({ ...w, days: null })).toBeNull();
    expect(parseSaved(null)).toBeNull();
  });
});

describe('time words', () => {
  it('says how long ago', () => {
    expect(ago(30_000)).toBe('just now');
    expect(ago(5 * 60_000)).toBe('5 min ago');
    expect(ago(2 * 3_600_000)).toBe('2 hours ago');
    expect(ago(30 * 3_600_000)).toBe('yesterday');
  });
  it('formats a place’s wall-clock time without shifting it', () => {
    expect(wall('2026-12-11T17:00').toISOString()).toBe('2026-12-11T17:00:00.000Z');
    expect(hourLabel('2026-12-11T17:00', false)).toMatch(/17/);
    expect(weekday('2026-12-11')).toBe('Fri');
    expect(wall('nonsense').getTime()).toBeNaN();
  });
});

import { clockLabel, MAX_PLACES, parseOverviews, parsePlaceList, placeKey } from '../src/weather/model';

describe('saved places', () => {
  const p = (n: number) => ({ name: `P${n}`, region: '', lat: n, lon: n });
  it('drops bad, duplicate and surplus entries', () => {
    expect(parsePlaceList(null)).toEqual([]);
    expect(parsePlaceList([p(1), p(1), { name: 'x' }, 'no', p(2)])).toEqual([p(1), p(2)]);
    expect(parsePlaceList(Array.from({ length: 30 }, (_, i) => p(i + 1)))).toHaveLength(MAX_PLACES);
  });
  it('treats places a few metres apart as the same', () => {
    expect(placeKey({ name: 'a', region: '', lat: 41.8781, lon: -87.6298 })).toBe(placeKey({ name: 'b', region: '', lat: 41.8779, lon: -87.6301 }));
  });
});

describe('overviews', () => {
  const one = { current: { time: '2026-12-11T17:45', temperature_2m: 3.1, weather_code: 71, is_day: 0 }, daily: { temperature_2m_max: [5], temperature_2m_min: [-2] } };
  it('reads one place sent as an object', () => {
    expect(parseOverviews(one, 1)).toEqual([{ time: '2026-12-11T17:45', temp: 3.1, code: 71, isDay: false, high: 5, low: -2 }]);
  });
  it('reads several places sent as a list, with null for a broken one', () => {
    const out = parseOverviews([one, { current: {} }], 3);
    expect(out[0]).not.toBeNull();
    expect(out[1]).toBeNull();
    expect(out[2]).toBeNull();
  });
  it('formats a local clock time', () => {
    expect(clockLabel('2026-12-11T17:45', false)).toMatch(/17:45/);
  });
});
