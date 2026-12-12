import { parseOverviews, parsePlaces, parseWeather, type Overview, type Place, type Weather } from './model';

const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING = 'https://geocoding-api.open-meteo.com/v1/search';

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`The weather service answered ${response.status}`);
  return response.json();
}

export async function fetchWeather(place: Place, signal?: AbortSignal): Promise<Weather> {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,uv_index,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset',
    forecast_days: '7',
    timezone: 'auto',
  });
  const weather = parseWeather(await getJson(`${FORECAST}?${params}`, signal));
  if (!weather) throw new Error('The weather service sent something unexpected');
  return weather;
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ name: query, count: '8', language: 'en', format: 'json' });
  return parsePlaces(await getJson(`${GEOCODING}?${params}`, signal));
}

export async function fetchOverviews(places: Place[], signal?: AbortSignal): Promise<(Overview | null)[]> {
  if (places.length === 0) return [];
  const params = new URLSearchParams({
    latitude: places.map((p) => p.lat).join(','),
    longitude: places.map((p) => p.lon).join(','),
    current: 'temperature_2m,weather_code,is_day',
    daily: 'temperature_2m_max,temperature_2m_min',
    forecast_days: '1',
    timezone: 'auto',
  });
  return parseOverviews(await getJson(`${FORECAST}?${params}`, signal), places.length);
}
