export interface Pollen {
  name: string;
  /** Grains per cubic metre. */
  value: number;
}

export interface Air {
  /** US air quality index, 0–500. */
  aqi: number;
  /** µg/m³ */
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
  /** Only the kinds the service has data for (it covers Europe). Empty elsewhere. */
  pollen: Pollen[];
}

export const POLLEN_KINDS = [
  ['alder_pollen', 'Alder'],
  ['birch_pollen', 'Birch'],
  ['grass_pollen', 'Grass'],
  ['mugwort_pollen', 'Mugwort'],
  ['olive_pollen', 'Olive'],
  ['ragweed_pollen', 'Ragweed'],
] as const;

export const AIR_FIELDS = ['us_aqi', 'pm2_5', 'pm10', 'ozone', ...POLLEN_KINDS.map(([key]) => key)].join(',');

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

/** Reads an Open-Meteo air quality answer. Returns null if there is no air quality figure. */
export function parseAir(json: unknown): Air | null {
  const c = (json as { current?: Record<string, unknown> } | null)?.current;
  const aqi = num(c?.us_aqi);
  if (!c || aqi === null) return null;
  return {
    aqi,
    pm25: num(c.pm2_5),
    pm10: num(c.pm10),
    ozone: num(c.ozone),
    pollen: POLLEN_KINDS.flatMap(([key, name]) => {
      const value = num(c[key]);
      return value === null ? [] : [{ name, value }];
    }),
  };
}

export const AQI_MAX = 300;

export function aqiLevel(aqi: number): string {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
}

export function pollenLevel(grains: number): string {
  if (grains < 1) return 'None';
  if (grains < 20) return 'Low';
  if (grains < 80) return 'Moderate';
  if (grains < 200) return 'High';
  return 'Very high';
}

/** The worst pollen right now, for the single pollen gauge. */
export const worstPollen = (pollen: Pollen[]): Pollen | null => pollen.reduce<Pollen | null>((a, p) => (!a || p.value > a.value ? p : a), null);
