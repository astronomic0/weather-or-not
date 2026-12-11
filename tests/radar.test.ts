import { describe, expect, it } from 'vitest';
import { frameAge, parseFrames, baseUrl, radarUrl } from '../src/radar/frames';
import { panned, project, tilesFor, toScreen, unproject, TILE } from '../src/radar/mercator';

describe('mercator', () => {
  it('puts the centre of the world in the middle', () => {
    expect(project({ lat: 0, lon: 0 }, 0)).toEqual({ x: TILE / 2, y: TILE / 2 });
    const back = unproject(...(Object.values(project({ lat: 28.54, lon: -81.38 }, 6)) as [number, number]), 6);
    expect(back.lat).toBeCloseTo(28.54, 6);
    expect(back.lon).toBeCloseTo(-81.38, 6);
  });
  it('dragging right moves the map left under you', () => {
    const c = panned({ lat: 40, lon: -100 }, 5, 100, 0);
    expect(c.lon).toBeLessThan(-100);
    expect(c.lat).toBeCloseTo(40, 6);
  });
  it('covers the screen with tiles', () => {
    const tiles = tilesFor({ lat: 28.5, lon: -81.4 }, 6, 6, 1000, 600);
    expect(tiles.length).toBeGreaterThanOrEqual(12);
    expect(Math.min(...tiles.map((t) => t.left))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map((t) => t.left + t.size))).toBeGreaterThanOrEqual(1000);
    expect(Math.min(...tiles.map((t) => t.top))).toBeLessThanOrEqual(0);
    expect(Math.max(...tiles.map((t) => t.top + t.size))).toBeGreaterThanOrEqual(600);
    expect(new Set(tiles.map((t) => t.key)).size).toBe(tiles.length);
  });
  it('stretches coarser tiles when zoomed past a source', () => {
    const tiles = tilesFor({ lat: 28.5, lon: -81.4 }, 9, 7, 800, 500);
    expect(tiles[0]!.size).toBe(TILE * 4);
    expect(tiles.every((t) => t.level === 7)).toBe(true);
  });
  it('wraps tiles across the date line and stays inside the world vertically', () => {
    const tiles = tilesFor({ lat: 80, lon: 179 }, 3, 3, 1200, 900);
    expect(tiles.every((t) => t.x >= 0 && t.x < 8 && t.y >= 0 && t.y < 8)).toBe(true);
  });
  it('places a point on screen, using the nearest copy of the world', () => {
    expect(toScreen({ lat: 10, lon: 20 }, { lat: 10, lon: 20 }, 5, 800, 600)).toEqual({ x: 400, y: 300 });
    const near = toScreen({ lat: 0, lon: -179 }, { lat: 0, lon: 179 }, 3, 800, 600);
    expect(Math.abs(near.x - 400)).toBeLessThan(100);
  });
});

describe('radar frames', () => {
  const good = { host: 'https://tilecache.rainviewer.com', radar: { past: [{ time: 200, path: '/v2/radar/bbb2' }, { time: 100, path: '/v2/radar/aaa1' }], nowcast: [] } };
  it('reads and sorts the pictures', () => {
    expect(parseFrames(good)!.frames.map((f) => f.time)).toEqual([100, 200]);
  });
  it('drops bad entries and rejects a foreign host', () => {
    expect(parseFrames({ ...good, radar: { past: [{ time: 1, path: '../evil' }, { time: 'x', path: '/v2/radar/a' }, ...good.radar.past] } })!.frames).toHaveLength(2);
    expect(parseFrames({ ...good, host: 'https://evil.example.com' })).toBeNull();
    expect(parseFrames({ ...good, radar: { past: [] } })).toBeNull();
    expect(parseFrames(null)).toBeNull();
  });
  it('builds tile addresses', () => {
    const f = parseFrames(good)!;
    expect(radarUrl(f, f.frames[0]!, 6, 17, 26)).toBe('https://tilecache.rainviewer.com/v2/radar/aaa1/256/6/17/26/2/1_1.png');
    expect(baseUrl(true, 'base', 6, 17, 26)).toBe('https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/6/26/17');
    expect(baseUrl(false, 'labels', 6, 17, 26)).toContain('World_Light_Gray_Reference');
  });
  it('describes how old a picture is', () => {
    expect(frameAge(1000, 1000)).toBe('Latest');
    expect(frameAge(1000 - 600, 1000)).toBe('10 min earlier');
    expect(frameAge(1000 - 4500, 1000)).toBe('1 h 15 min earlier');
  });
});
