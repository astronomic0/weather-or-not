import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import land from 'world-atlas/land-110m.json';
import { unwrap } from './land';

/** Fills the continents onto a flat (equirectangular) map, in the current fill style. */
export function drawLand(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const topology = land as unknown as Topology<{ land: GeometryCollection }>;
  for (const f of feature(topology, topology.objects.land).features) {
    const g = f.geometry;
    const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const rings of polygons) {
      // Drawn three times, one map-width apart, so parts past either edge reappear on the other.
      for (const shift of [-360, 0, 360]) {
        ctx.beginPath();
        for (const ring of rings) {
          unwrap(ring).forEach(([lon, lat], i) => ctx[i ? 'lineTo' : 'moveTo']((lon + shift + 180) * (width / 360), (90 - lat) * (height / 180)));
          ctx.closePath();
        }
        ctx.fill('evenodd');
      }
    }
  }
  // The data stops short of the South Pole, which is land.
  ctx.fillRect(0, height * (174.5 / 180), width, height);
}
