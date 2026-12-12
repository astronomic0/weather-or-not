const R = 46;

/** The moon as seen from the northern hemisphere: lit on the right while waxing, on the left while waning. */
export function Moon({ phase }: { phase: number }) {
  const waxing = phase < 0.5;
  const k = Math.cos(2 * Math.PI * phase);
  const full = Math.abs(k) > 0.995 && k < 0;
  const dark = Math.abs(k) > 0.995 && k > 0;
  // Lit rim from top to bottom, then back along the terminator.
  const lit = `M 0 ${-R} A ${R} ${R} 0 0 1 0 ${R} A ${Math.abs(k) * R} ${R} 0 0 ${k > 0 ? 0 : 1} 0 ${-R} Z`;
  return (
    <svg viewBox="-50 -50 100 100" className="moon" aria-hidden>
      <circle r={R} className="moon-dark" />
      {full ? <circle r={R} className="moon-lit" /> : !dark && <path d={lit} className="moon-lit" transform={waxing ? undefined : 'scale(-1 1)'} />}
    </svg>
  );
}
