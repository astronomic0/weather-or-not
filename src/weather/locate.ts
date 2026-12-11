import type { Place } from './model';

/** Asks the device where it is. Coordinates are rounded to about a kilometre. */
export function locate(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('This device cannot say where it is. Search for a city instead.'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ name: 'My location', region: '', lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }),
      (e) =>
        reject(
          new Error(
            e.code === e.PERMISSION_DENIED
              ? 'Location is turned off for this app. Turn it on in your settings, or search for a city instead.'
              : 'Could not find your location. Search for a city instead.',
          ),
        ),
      { timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  });
}
