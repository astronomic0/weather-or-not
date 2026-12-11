/** Web Mercator maths for a slippy map: the same tiling scheme every web map uses. */
export const TILE = 256;
export const MAX_LAT = 85.0511;

export interface LatLon {
  lat: number;
  lon: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Position in pixels from the map's top-left corner, at a zoom level. */
export function project({ lat, lon }: LatLon, zoom: number): { x: number; y: number } {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((clamp(lat, -MAX_LAT, MAX_LAT) * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

export function unproject(x: number, y: number, zoom: number): LatLon {
  const size = TILE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / size;
  const lon = (x / size) * 360 - 180;
  return { lat: clamp((180 / Math.PI) * Math.atan(Math.sinh(n)), -MAX_LAT, MAX_LAT), lon: ((((lon + 180) % 360) + 360) % 360) - 180 };
}

/** The point reached by dragging the map by this many screen pixels. */
export function panned(center: LatLon, zoom: number, dx: number, dy: number): LatLon {
  const c = project(center, zoom);
  return unproject(c.x - dx, c.y - dy, zoom);
}

export interface Tile {
  /** Unique even when the world repeats side to side. */
  key: string;
  /** Tile coordinates at `level`, with x wrapped into range. */
  level: number;
  x: number;
  y: number;
  /** Where it sits on screen, in pixels. */
  left: number;
  top: number;
  size: number;
}

/**
 * The tiles that cover a screen. `level` can be lower than `zoom` when a
 * source has no sharper tiles: they are drawn larger instead.
 */
export function tilesFor(center: LatLon, zoom: number, level: number, width: number, height: number): Tile[] {
  const scale = 2 ** (zoom - level);
  const c = project(center, level);
  const count = 2 ** level;
  const x0 = Math.floor((c.x - width / 2 / scale) / TILE);
  const x1 = Math.floor((c.x + width / 2 / scale) / TILE);
  const y0 = Math.max(0, Math.floor((c.y - height / 2 / scale) / TILE));
  const y1 = Math.min(count - 1, Math.floor((c.y + height / 2 / scale) / TILE));
  const tiles: Tile[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const wrapped = ((x % count) + count) % count;
      tiles.push({
        key: `${level}/${wrapped}/${y}@${x}`,
        level,
        x: wrapped,
        y,
        left: width / 2 + (x * TILE - c.x) * scale,
        top: height / 2 + (y * TILE - c.y) * scale,
        size: TILE * scale,
      });
    }
  }
  return tiles;
}

/** Where a point sits on screen, given the map's centre and zoom. */
export function toScreen(point: LatLon, center: LatLon, zoom: number, width: number, height: number) {
  const p = project(point, zoom);
  const c = project(center, zoom);
  const world = TILE * 2 ** zoom;
  // The world repeats sideways; take the copy nearest the centre.
  let dx = p.x - c.x;
  if (dx > world / 2) dx -= world;
  else if (dx < -world / 2) dx += world;
  return { x: width / 2 + dx, y: height / 2 + (p.y - c.y) };
}
