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
