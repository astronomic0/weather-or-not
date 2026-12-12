/** A half-circle dial: coloured bands, a needle, the reading in the middle. */
export interface Band {
  /** Where the band ends, on the 0–max scale. */
  to: number;
  color: string;
}

const R = 80;
const point = (fraction: number, r = R) => {
  const a = Math.PI * (1 - fraction);
  return [100 + r * Math.cos(a), 100 - r * Math.sin(a)] as const;
};
const arc = (from: number, to: number) => {
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

export function Gauge({ title, value, max, bands, text, sub }: { title: string; value: number | null; max: number; bands: Band[]; text: string; sub: string }) {
  const fraction = value === null ? 0 : Math.max(0, Math.min(1, value / max));
  const [nx, ny] = point(fraction, R - 18);
  let start = 0;
  return (
    <figure className="gauge" aria-label={`${title}: ${text}, ${sub}`}>
      <svg viewBox="0 0 200 112" aria-hidden>
        <path d={arc(0, 1)} className="track" />
        {bands.map((b) => {
          const from = start;
          start = Math.min(1, b.to / max);
          return <path key={b.to} d={arc(from, start)} stroke={b.color} className="band" opacity={value === null ? 0.25 : 1} />;
        })}
        {value !== null && (
          <>
            <line x1="100" y1="100" x2={nx} y2={ny} className="needle" />
            <circle cx="100" cy="100" r="6" className="hub" />
          </>
        )}
      </svg>
      <div className="gauge-value">{text}</div>
      <figcaption>
        <strong>{title}</strong>
        <span>{sub}</span>
      </figcaption>
    </figure>
  );
}
