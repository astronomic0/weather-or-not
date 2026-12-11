import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { drawLand } from './drawLand';
import { spread } from './labels';
import { subsolarPoint } from './sun';

const rad = THREE.MathUtils.degToRad;

/** Matches how THREE.SphereGeometry wraps an equirectangular map. */
function onSphere(lat: number, lon: number, radius = 1) {
  const phi = rad(lon + 180);
  const theta = rad(90 - lat);
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)).multiplyScalar(radius);
}

/** Land drawn white on black, used as a mask by the globe's shader. */
function landMask() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillRect(0, 0, 2048, 1024);
  ctx.fillStyle = '#fff';
  drawLand(ctx, 2048, 1024);
  return new THREE.CanvasTexture(canvas);
}

export interface Pin {
  id: string;
  lat: number;
  lon: number;
  /** What the tag beside the pin says. */
  label: string;
}

interface Props {
  pins: Pin[];
  focus: Pin | undefined;
  color: string;
  dark: boolean;
  ocean: string;
  land: string;
  onPick: (id: string) => void;
}

/** Drag to spin, click a tag to open that place. The lit half is where it is currently day. */
export function Globe({ pins: places, focus, color, dark, ocean, land: ground, onPick }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<string, HTMLButtonElement>());
  const live = useRef({ places, color, dark, ocean, ground });
  live.current = { places, color, dark, ocean, ground };
  const aim = useRef({ x: rad(focus?.lat ?? 20), y: -Math.PI / 2 - rad(focus?.lon ?? 0) });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!focus) return;
    const y = -Math.PI / 2 - rad(focus.lon);
    // Turn the short way round.
    const turn = Math.PI * 2;
    aim.current = { x: rad(focus.lat), y: y + Math.round((aim.current.y - y) / turn) * turn };
  }, [focus]);

  useEffect(() => {
    const element = canvas.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.z = 4.1;

    const uniforms = {
      mask: { value: landMask() },
      sun: { value: new THREE.Vector3(1, 0, 0) },
      ocean: { value: new THREE.Color() },
      ground: { value: new THREE.Color() },
      night: { value: 0.3 },
    };
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 64),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: 'varying vec2 vUv; varying vec3 vPoint; void main() { vUv = uv; vPoint = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D mask; uniform vec3 sun; uniform vec3 ocean; uniform vec3 ground; uniform float night;
          varying vec2 vUv; varying vec3 vPoint;
          void main() {
            vec3 base = mix(ocean, ground, texture2D(mask, vUv).r);
            float light = mix(night, 1.0, smoothstep(-0.12, 0.18, dot(normalize(vPoint), sun)));
            gl_FragColor = vec4(base * light, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    const globe = new THREE.Group();
    globe.add(earth);
    const pins = new THREE.Group();
    globe.add(pins);
    scene.add(globe);

    const pinShape = new THREE.SphereGeometry(0.022, 16, 12);
    const pinPaint = new THREE.MeshBasicMaterial();

    let dragging: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      element.setPointerCapture(e.pointerId);
      dragging = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      aim.current.y += (e.clientX - dragging.x) * 0.008;
      aim.current.x = THREE.MathUtils.clamp(aim.current.x + (e.clientY - dragging.y) * 0.008, -1.3, 1.3);
      dragging = { x: e.clientX, y: e.clientY };
    };
    const up = () => (dragging = null);
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);

    globe.rotation.set(aim.current.x, aim.current.y, 0);
    let frame = 0;
    let drawn = '';
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { places: list, color: accent, dark: isDark, ocean: sea, ground: soil } = live.current;
      const size = Math.min(element.clientWidth, element.clientHeight);
      globe.rotation.x += (aim.current.x - globe.rotation.x) * 0.15;
      globe.rotation.y += (aim.current.y - globe.rotation.y) * 0.15;
      // Redraw only when something visible changed.
      const state = [size, globe.rotation.x.toFixed(3), globe.rotation.y.toFixed(3), accent, isDark, sea, soil, list.map((c) => c.id + c.label), Math.floor(Date.now() / 60_000)].join();
      if (state === drawn || !size) return;
      drawn = state;
      renderer.setSize(element.clientWidth, element.clientHeight, false);
      camera.aspect = element.clientWidth / element.clientHeight;
      camera.updateProjectionMatrix();
      const sun = subsolarPoint(new Date());
      uniforms.sun.value.copy(onSphere(sun.lat, sun.lon));
      uniforms.ocean.value.set(sea);
      uniforms.ground.value.set(soil);
      uniforms.night.value = isDark ? 0.22 : 0.42;
      pinPaint.color.set(accent);
      pins.clear();
      for (const c of list) {
        const pin = new THREE.Mesh(pinShape, pinPaint);
        pin.position.copy(onSphere(c.lat, c.lon, 1.012));
        pins.add(pin);
      }
      renderer.render(scene, camera);
      const spots = list.map((c) => {
        const point = onSphere(c.lat, c.lon, 1.02).applyEuler(globe.rotation);
        const facing = point.z > 0.3;
        point.project(camera);
        return { id: c.id, facing, x: ((point.x + 1) / 2) * element.clientWidth, y: ((1 - point.y) / 2) * element.clientHeight };
      });
      for (const tag of labels.current.values()) {
        tag.style.opacity = '0';
        tag.style.pointerEvents = 'none';
      }
      for (const spot of spread(spots.filter((s) => s.facing))) {
        const tag = labels.current.get(spot.id);
        if (!tag) continue;
        tag.style.opacity = '1';
        tag.style.pointerEvents = 'auto';
        tag.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      uniforms.mask.value.dispose();
      earth.geometry.dispose();
      earth.material.dispose();
      pinShape.dispose();
      pinPaint.dispose();
      renderer.dispose();
    };
  }, []);

  if (failed) return <p className="sub">This device cannot draw the 3D globe. Try the grid or list.</p>;
  return (
    <div className="globe">
      <canvas ref={canvas} aria-label="Globe showing your places, with day and night" />
      {places.map((c) => (
        <button
          key={c.id}
          className="pin-label"
          ref={(node) => {
            if (node) labels.current.set(c.id, node);
            else labels.current.delete(c.id);
          }}
          onClick={() => onPick(c.id)}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}
