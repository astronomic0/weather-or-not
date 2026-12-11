import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { angleDelta, takeSteps, wrap } from '../lib/dial';
import { sounds } from '../lib/sound';
import { createScene, puck } from './scene';

interface Props {
  label: string;
  count: number;
  value: number;
  valueText: string;
  color: string;
  body: string;
  /** Called with the number of clicks turned: positive is clockwise. */
  onTurn: (steps: number) => void;
}

/** A knurled knob. Drag it round, scroll over it, or use the arrow keys. */
export function Dial({ label, count, value, valueText, color, body, onTurn }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const step = (Math.PI * 2) / count;
  // Unwrapped position, so the knob keeps turning the same way past the end.
  const position = useRef(value);
  const view = useRef<{ invalidate(): void; paint(color: string, body: string): void } | null>(null);
  const latest = useRef(onTurn);
  latest.current = onTurn;

  const turn = (steps: number) => {
    if (!steps) return;
    position.current += steps;
    sounds.detent();
    latest.current(steps);
    view.current?.invalidate();
  };

  useEffect(() => {
    const element = canvas.current!;
    const knob = new THREE.Group();
    const shell = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.25 });
    const accent = new THREE.MeshStandardMaterial({ roughness: 0.35 });
    let angle = position.current * step;
    let speed = 0;

    let handle: ReturnType<typeof createScene>;
    try {
      handle = createScene(element, () => {
        const target = position.current * step;
        speed = (speed + (target - angle) * 0.22) * 0.66; // damped spring
        angle += speed;
        const moving = Math.abs(speed) > 0.0005 || Math.abs(target - angle) > 0.0005;
        knob.rotation.y = -(moving ? angle : (angle = target));
        return moving;
      });
    } catch {
      element.classList.add('no-webgl'); // Still usable: drag, scroll and keys work.
      return;
    }

    knob.add(puck(1.2, 0.62, 0.16, shell));
    for (let i = 0; i < 56; i++) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.09), shell);
      const a = (i / 56) * Math.PI * 2;
      ridge.position.set(Math.sin(a) * 1.2, 0.24, Math.cos(a) * 1.2);
      ridge.rotation.y = a;
      ridge.castShadow = true;
      knob.add(ridge);
    }
    const marker = puck(0.13, 0.08, 0.04, accent);
    marker.position.set(0, 0.6, -0.78);
    knob.add(marker);
    handle.scene.add(knob);

    view.current = {
      invalidate: handle.invalidate,
      paint(c, b) {
        accent.color.set(c);
        shell.color.set(b);
        handle.invalidate();
      },
    };
    return () => {
      view.current = null;
      handle.dispose();
    };
  }, [step]);

  useEffect(() => {
    view.current?.paint(color, body);
  }, [color, body]);

  // Follow changes made elsewhere, taking the short way round.
  useEffect(() => {
    let steps = wrap(value - wrap(position.current, count), count);
    if (steps > count / 2) steps -= count;
    position.current += steps;
    view.current?.invalidate();
  }, [value, count]);

  useEffect(() => {
    const element = canvas.current!;
    let last: number | null = null;
    let dragged = 0;
    let scrolled = 0;
    const angleAt = (e: PointerEvent) => {
      const r = element.getBoundingClientRect();
      return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    };
    const down = (e: PointerEvent) => {
      element.setPointerCapture(e.pointerId);
      last = angleAt(e);
      dragged = 0;
    };
    const move = (e: PointerEvent) => {
      if (last === null) return;
      const next = angleAt(e);
      const [steps, rest] = takeSteps(dragged + angleDelta(last, next), step);
      last = next;
      dragged = rest;
      turn(steps);
    };
    const up = () => (last = null);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const [steps, rest] = takeSteps(scrolled + e.deltaY + e.deltaX, 40);
      scrolled = rest;
      turn(Math.max(-2, Math.min(2, steps)));
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('wheel', wheel);
    };
  }, [count, step]);

  return (
    <canvas
      ref={canvas}
      className="knob"
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuenow={value}
      aria-valuetext={valueText}
      onKeyDown={(e) => {
        const steps = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (steps) {
          e.preventDefault();
          turn(steps);
        }
      }}
    />
  );
}
