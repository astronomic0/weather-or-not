export interface Frame {
  /** Unix seconds. */
  time: number;
  path: string;
}

export interface Frames {
  host: string;
  frames: Frame[];
}

/** The newest radar zoom the service has tiles for. Closer views stretch these. */
export const RADAR_MAX_ZOOM = 7;
export const MAP_MIN_ZOOM = 3;
export const MAP_MAX_ZOOM = 9;

/** Reads RainViewer's list of radar pictures. Anything that does not look right is dropped. */
export function parseFrames(json: unknown): Frames | null {
  const j = json as { host?: unknown; radar?: { past?: unknown; nowcast?: unknown } } | null;
  if (typeof j?.host !== 'string' || !/^https:\/\/[a-z0-9.-]+\.rainviewer\.com$/.test(j.host)) return null;
  const all = [...(Array.isArray(j.radar?.past) ? (j.radar!.past as unknown[]) : []), ...(Array.isArray(j.radar?.nowcast) ? (j.radar!.nowcast as unknown[]) : [])];
  const frames = all.flatMap((f): Frame[] => {
    const frame = f as { time?: unknown; path?: unknown } | null;
    return typeof frame?.time === 'number' && Number.isFinite(frame.time) && typeof frame.path === 'string' && /^\/v2\/radar\/[a-z0-9]+$/.test(frame.path)
      ? [{ time: frame.time, path: frame.path }]
      : [];
  });
  return frames.length ? { host: j.host, frames: frames.sort((a, b) => a.time - b.time) } : null;
}

export async function fetchFrames(signal?: AbortSignal): Promise<Frames> {
  const response = await fetch('https://api.rainviewer.com/public/weather-maps.json', { signal });
  if (!response.ok) throw new Error(`The radar service answered ${response.status}`);
  const frames = parseFrames(await response.json());
  if (!frames) throw new Error('The radar service sent something unexpected');
  return frames;
}

/** Colour scheme 2 (blue to purple) with smoothing and snow shown. */
export const radarUrl = (f: Frames, frame: Frame, level: number, x: number, y: number) => `${f.host}${frame.path}/256/${level}/${x}/${y}/2/1_1.png`;

/** Esri's grey canvas map, in light and dark, with its place names as a separate layer. */
export function baseUrl(dark: boolean, kind: 'base' | 'labels', level: number, x: number, y: number) {
  return `https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${dark ? 'Dark' : 'Light'}_Gray_${kind === 'base' ? 'Base' : 'Reference'}/MapServer/tile/${level}/${y}/${x}`;
}

/** How far a picture is from the newest one, in plain words. */
export function frameAge(time: number, newest: number): string {
  const minutes = Math.round((newest - time) / 60);
  return minutes <= 0 ? 'Latest' : minutes < 60 ? `${minutes} min earlier` : `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min ` : ''}earlier`;
}
