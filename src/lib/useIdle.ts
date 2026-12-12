import { useEffect, useState } from 'react';

/** True after a few seconds without input, so the controls can fade away. */
export function useIdle(delay = 5000): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), delay);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin'];
    events.forEach((e) => addEventListener(e, wake, { passive: true }));
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => removeEventListener(e, wake));
    };
  }, [delay]);
  return idle;
}
