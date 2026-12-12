import { describe, expect, it } from 'vitest';
import { fromLocal, localText, moonLit, moonName, moonPhase, nextMoon, solarAltitude, sunTimes } from '../src/sky/sun';
import { parseWeather, parseSaved } from '../src/weather/model';

const ORLANDO = { lat: 28.54, lon: -81.38 };

describe('sun', () => {
  it('puts the sun nearly overhead at the equator on an equinox noon', () => {
    expect(solarAltitude(Date.UTC(2026, 2, 20, 12, 0), 0, 0)).toBeGreaterThan(85);
  });
  it('is below the horizon at midnight and above at noon', () => {
    expect(solarAltitude(Date.UTC(2026, 11, 11, 17, 0), ORLANDO.lat, ORLANDO.lon)).toBeGreaterThan(30);
    expect(solarAltitude(Date.UTC(2026, 11, 11, 5, 0), ORLANDO.lat, ORLANDO.lon)).toBeLessThan(-30);
  });
  it('finds golden hour 30 to 60 minutes around sunset and sunrise (Orlando, 11 Dec)', () => {
    const offset = -18000;
    const t = sunTimes(fromLocal('2026-12-11T07:07', offset), fromLocal('2026-12-11T17:29', offset), ORLANDO.lat, ORLANDO.lon);
    const eveningMin = (t.set - t.goldenEveningStart!) / 60000;
    const morningMin = (t.goldenMorningEnd! - t.rise) / 60000;
    expect(eveningMin).toBeGreaterThan(30);
    expect(eveningMin).toBeLessThan(60);
    expect(morningMin).toBeGreaterThan(30);
    expect(morningMin).toBeLessThan(60);
    expect(localText(t.noon, offset)).toBe('2026-12-11T12:18');
    expect(t.daylight).toBeCloseTo(10.37, 1);
  });
  it('has no golden hour when the sun never climbs high', () => {
    const t = sunTimes(Date.UTC(2026, 11, 21, 9, 0), Date.UTC(2026, 11, 21, 12, 0), 69, 19);
    expect(t.goldenMorningEnd).toBeNull();
  });
});

describe('moon', () => {
  it('is new at the reference new moon and full about two weeks on', () => {
    expect(moonPhase(Date.UTC(2000, 0, 6, 18, 14))).toBeCloseTo(0, 3);
    expect(moonPhase(Date.UTC(2026, 11, 24, 1, 28))).toBeGreaterThan(0.47);
    expect(moonPhase(Date.UTC(2026, 11, 24, 1, 28))).toBeLessThan(0.53);
    expect(moonName(0.5)).toBe('Full moon');
    expect(moonName(0.99)).toBe('New moon');
    expect(moonLit(0.5)).toBeCloseTo(1);
    expect(moonLit(0)).toBeCloseTo(0);
  });
  it('finds the next full moon after a date', () => {
    const next = nextMoon(Date.UTC(2026, 11, 11), 0.5);
    expect(Math.abs(next - Date.UTC(2026, 11, 24, 1, 28)) / 86_400_000).toBeLessThan(1);
  });
});

describe('forecast sun times', () => {
  const base = {
    utc_offset_seconds: -18000,
    current: { time: '2026-12-11T19:00', temperature_2m: 20, apparent_temperature: 20, relative_humidity_2m: 50, wind_speed_10m: 5, wind_direction_10m: 90, pressure_msl: 1015, weather_code: 0, is_day: 0 },
    hourly: { time: ['2026-12-11T19:00'], temperature_2m: [20], apparent_temperature: [20], relative_humidity_2m: [50], wind_speed_10m: [5], wind_direction_10m: [90], pressure_msl: [1015], weather_code: [0] },
    daily: { time: ['2026-12-11'], weather_code: [0], temperature_2m_max: [22], temperature_2m_min: [10], sunrise: ['2026-12-11T07:07'], sunset: ['bad'] },
  };
  it('keeps good sun times, drops bad ones, and records the offset', () => {
    const w = parseWeather(base)!;
    expect(w.offset).toBe(-18000);
    expect(w.days[0]!.sunrise).toBe('2026-12-11T07:07');
    expect(w.days[0]!.sunset).toBeUndefined();
  });
  it('drops saved copies that predate the offset', () => {
    const w = parseWeather(base)!;
    expect(parseSaved(w)).not.toBeNull();
    const { offset: _gone, ...old } = w;
    expect(parseSaved(old)).toBeNull();
  });
});
