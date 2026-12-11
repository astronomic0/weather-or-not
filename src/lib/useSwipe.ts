import { useEffect, useRef } from 'react';

/** Two-finger sideways swipe on the main area. One swipe moves one screen. */
export function useSwipe(move: (direction: 1 | -1) => void) {
  const latest = useRef(move);
  latest.current = move;
  useEffect(() => {
    let total = 0;
    let locked = false;
    let quiet = 0;
    const wheel = (e: WheelEvent) => {
      // Swiping must not throw away something half-written.
      if (document.querySelector('.scrim, .editor, .ringer, .saver')) return;
      if (!(e.target as Element).closest('main') || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      clearTimeout(quiet);
      // Wait for the trackpad's momentum to end before accepting another swipe.
      quiet = window.setTimeout(() => {
        total = 0;
        locked = false;
      }, 180);
      if (locked) return;
      total += e.deltaX;
      if (Math.abs(total) > 90) {
        locked = true;
        latest.current(total > 0 ? 1 : -1);
      }
    };
    addEventListener('wheel', wheel, { passive: true });
    return () => removeEventListener('wheel', wheel);
  }, []);
}
