import { useEffect, useMemo, useRef, useState } from 'react';
import { sounds } from '../lib/sound';
import { useShortcuts } from '../ui/useShortcuts';
import { placeKey, type Place } from '../weather/model';
import { baseUrl, fetchFrames, frameAge, MAP_MAX_ZOOM, MAP_MIN_ZOOM, radarUrl, RADAR_MAX_ZOOM, type Frames } from './frames';
import { panned, tilesFor, toScreen, type LatLon } from './mercator';

const STEP_MS = 550;
const DWELL_MS = 1600;
const REFRESH = 5 * 60 * 1000;
const START_ZOOM = 6;

/** The list of radar pictures, refreshed every few minutes while this screen is open. */
function useFrames() {
  const [frames, setFrames] = useState<Frames | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchFrames(controller.signal)
      .then((f) => {
        setFrames(f);
        setFailed(false);
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState !== 'hidden' && setAttempt((n) => n + 1), REFRESH);
    return () => clearInterval(timer);
  }, []);
  return { frames, failed, retry: () => setAttempt((n) => n + 1) };
}

export function RadarView({ place, places, dark, hour12 }: { place: Place; places: Place[]; dark: boolean; hour12: boolean }) {
  const [center, setCenter] = useState<LatLon>({ lat: place.lat, lon: place.lon });
  const [zoom, setZoom] = useState(START_ZOOM);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const { frames, failed, retry } = useFrames();
  const [index, setIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  // A different place moves the map there.
  useEffect(() => {
    setCenter({ lat: place.lat, lon: place.lon });
  }, [placeKey(place)]);

  useEffect(() => {
    const element = box.current!;
    const measure = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Show the newest picture when the list arrives or changes.
  const count = frames?.frames.length ?? 0;
  const newest = count - 1;
  const shown = Math.min(index ?? newest, newest);
  useEffect(() => {
    setIndex(null);
  }, [frames?.frames[newest]?.path]);

  // Play: step through, pause on the newest, then start over.
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setTimeout(() => setIndex(shown >= newest ? 0 : shown + 1), shown >= newest ? DWELL_MS : STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, shown, newest, count]);

  // Radar is soft anyway, so one level coarser means a quarter of the downloads.
  const radarLevel = Math.max(MAP_MIN_ZOOM - 1, Math.min(zoom - 1, RADAR_MAX_ZOOM));
  const base = useMemo(() => tilesFor(center, zoom, zoom, size.w, size.h), [center, zoom, size.w, size.h]);
  const radar = useMemo(() => tilesFor(center, zoom, radarLevel, size.w, size.h), [center, zoom, radarLevel, size.w, size.h]);

  // The free radar service limits how fast tiles can be asked for, so only the picture on screen
  // is fetched at first. Pressing Play fetches the rest, a few at a time.
  const wanted = radar.map((t) => `${t.level}/${t.x}/${t.y}`).join();
  useEffect(() => {
    if (!playing || !frames || !wanted) return;
    let stopped = false;
    const urls = frames.frames.flatMap((frame) => radar.map((t) => radarUrl(frames, frame, t.level, t.x, t.y)));
    let next = 0;
    const fetchNext = () => {
      if (stopped || next >= urls.length) return;
      const image = new Image();
      image.onload = image.onerror = fetchNext;
      image.src = urls[next++]!;
    };
    for (let i = 0; i < 3; i++) fetchNext();
    return () => {
      stopped = true;
    };
  }, [playing, frames, wanted]);

  const zoomBy = (step: number) => setZoom((z) => Math.max(MAP_MIN_ZOOM, Math.min(MAP_MAX_ZOOM, z + step)));
  const move = (step: number) => {
    if (count < 2) return;
    setPlaying(false);
    setIndex(Math.max(0, Math.min(newest, shown + step)));
    sounds.detent();
  };

  useShortcuts({
    ' ': () => setPlaying((p) => !p),
    ',': () => move(-1),
    '.': () => move(1),
    '+': () => zoomBy(1),
    '=': () => zoomBy(1),
    '-': () => zoomBy(-1),
    c: () => setCenter({ lat: place.lat, lon: place.lon }),
  });

  // Drag to pan, scroll to zoom.
  useEffect(() => {
    const element = box.current!;
    let last: { x: number; y: number } | null = null;
    let scrolled = 0;
    let wait = 0;
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('button, input')) return;
      element.setPointerCapture(e.pointerId);
      last = { x: e.clientX, y: e.clientY };
    };
    const drag = (e: PointerEvent) => {
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      setCenter((c) => panned(c, zoomRef.current, dx, dy));
    };
    const up = () => (last = null);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      scrolled += e.deltaY;
      clearTimeout(wait);
      wait = window.setTimeout(() => (scrolled = 0), 160);
      if (Math.abs(scrolled) > 80) {
        zoomBy(scrolled < 0 ? 1 : -1);
        scrolled = 0;
      }
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', drag);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', drag);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('wheel', wheel);
      clearTimeout(wait);
    };
  }, []);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  // The picture just before this one stays underneath for a moment, so playing never flashes.
  const [track, setTrack] = useState<{ shown: number; under: number | null }>({ shown, under: null });
  if (track.shown !== shown) setTrack({ shown, under: track.shown });
  useEffect(() => {
    const timer = setTimeout(() => setTrack((t) => ({ ...t, under: null })), 400);
    return () => clearTimeout(timer);
  }, [track.shown]);
  const layers = frames && count ? [track.under, shown].filter((i): i is number => i !== null && i >= 0 && i < count) : [];

  const frame = frames?.frames[shown];
  const clock = frame ? new Date(frame.time * 1000).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12 }) : '';

  return (
    <div ref={box} className="radar" role="application" aria-label="Rain radar map">
      <div className="layer">
        {base.map((t) => (
          <img key={t.key} className="tile-img" alt="" draggable={false} src={baseUrl(dark, 'base', t.level, t.x, t.y)} style={{ left: t.left, top: t.top, width: t.size, height: t.size }} />
        ))}
      </div>
      {frames &&
        layers.map((i) => (
          <div key={frames.frames[i]!.path} className="layer rain">
            {radar.map((t) => (
              <img key={t.key} className="tile-img" alt="" draggable={false} onError={(e) => (e.currentTarget.style.visibility = 'hidden')} src={radarUrl(frames, frames.frames[i]!, t.level, t.x, t.y)} style={{ left: t.left, top: t.top, width: t.size, height: t.size }} />
            ))}
          </div>
        ))}
      <div className="layer">
        {base.map((t) => (
          <img key={t.key} className="tile-img" alt="" draggable={false} onError={(e) => (e.currentTarget.style.visibility = 'hidden')} src={baseUrl(dark, 'labels', t.level, t.x, t.y)} style={{ left: t.left, top: t.top, width: t.size, height: t.size }} />
        ))}
      </div>
      {size.w > 0 &&
        places.map((p) => {
          const at = toScreen(p, center, zoom, size.w, size.h);
          if (at.x < -60 || at.y < -30 || at.x > size.w + 60 || at.y > size.h + 30) return null;
          return (
            <span key={placeKey(p)} className={placeKey(p) === placeKey(place) ? 'dot here-dot' : 'dot'} style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
              <i />
              <b>{p.name}</b>
            </span>
          );
        })}
      <div className="zoom chrome">
        <button className="pill" aria-label="Zoom in" onClick={() => zoomBy(1)} disabled={zoom >= MAP_MAX_ZOOM}>
          +
        </button>
        <button className="pill" aria-label="Zoom out" onClick={() => zoomBy(-1)} disabled={zoom <= MAP_MIN_ZOOM}>
          −
        </button>
        <button className="pill" aria-label={`Centre on ${place.name}`} title="Centre on this place (C)" onClick={() => setCenter({ lat: place.lat, lon: place.lon })}>
          ◎
        </button>
      </div>
      <div className="player">
        {frames ? (
          <>
            <button className="pill" onClick={() => setPlaying((p) => !p)} title="Space">
              {playing ? 'Pause' : 'Play'}
            </button>
            <input type="range" min={0} max={newest} value={shown} aria-label="Radar time" onChange={(e) => (setPlaying(false), setIndex(Number(e.target.value)))} />
            <span className="stamp">
              <strong>{clock}</strong> {frame && frameAge(frame.time, frames.frames[newest]!.time)}
            </span>
          </>
        ) : failed ? (
          <button className="pill" onClick={retry}>
            Radar unavailable. Try again
          </button>
        ) : (
          <span className="stamp">Loading radar…</span>
        )}
        {zoom > RADAR_MAX_ZOOM && <span className="stamp">Radar is blurry this close</span>}
      </div>
      <p className="credit">Map: Esri, HERE, Garmin, © OpenStreetMap contributors · Radar: RainViewer</p>
    </div>
  );
}
