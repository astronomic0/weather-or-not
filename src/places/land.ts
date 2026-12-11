/**
 * Coastlines that cross the 180th meridian jump from one edge of a flat map to
 * the other. This keeps each ring continuous, so no line is drawn back across it.
 */
export function unwrap(ring: number[][]): [lon: number, lat: number][] {
  let offset = 0;
  return ring.map(([lon, lat], i) => {
    const previous = ring[i - 1];
    // Antarctica's closing edge along the pole really does span the whole map.
    if (previous && !(lat! < -89 && previous[1]! < -89)) {
      if (lon! - previous[0]! > 180) offset -= 360;
      else if (previous[0]! - lon! > 180) offset += 360;
    }
    return [lon! + offset, lat!];
  });
}
