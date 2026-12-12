import { describe, expect, it } from 'vitest';
import { aqiLevel, parseAir, pollenLevel, worstPollen } from '../src/air/model';

describe('air quality', () => {
  it('reads an answer without pollen (outside Europe)', () => {
    const air = parseAir({ current: { us_aqi: 35, pm2_5: 9.6, pm10: 10.8, ozone: 51, grass_pollen: null, birch_pollen: null } });
    expect(air).toEqual({ aqi: 35, pm25: 9.6, pm10: 10.8, ozone: 51, pollen: [] });
  });
  it('keeps the pollen it has, zeros included', () => {
    const air = parseAir({ current: { us_aqi: 54, grass_pollen: 0, birch_pollen: 120.5, alder_pollen: null } });
    expect(air!.pollen).toEqual([{ name: 'Birch', value: 120.5 }, { name: 'Grass', value: 0 }]);
    expect(worstPollen(air!.pollen)!.name).toBe('Birch');
  });
  it('rejects answers with no index', () => {
    expect(parseAir(null)).toBeNull();
    expect(parseAir({ current: { us_aqi: null } })).toBeNull();
    expect(parseAir({ current: { us_aqi: 'x' } })).toBeNull();
  });
  it('names the levels', () => {
    expect([0, 50, 51, 150, 201, 301].map(aqiLevel)).toEqual(['Good', 'Good', 'Moderate', 'Unhealthy for sensitive groups', 'Very unhealthy', 'Hazardous']);
    expect([0, 5, 30, 100, 300].map(pollenLevel)).toEqual(['None', 'Low', 'Moderate', 'High', 'Very high']);
  });
});
