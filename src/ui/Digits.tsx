import { useState } from 'react';

/** One character that rolls when it changes. */
function Digit({ value }: { value: string }) {
  const [pair, setPair] = useState({ value, previous: '' });
  if (pair.value !== value) setPair({ value, previous: pair.value });
  return (
    <span className="digit">
      {pair.previous && (
        <span key={`out-${pair.value}`} className="digit-out">
          {pair.previous}
        </span>
      )}
      <span key={pair.value} className={pair.previous ? 'digit-in' : undefined}>
        {pair.value}
      </span>
    </span>
  );
}

/** Text whose characters roll individually, counted from the right so units line up. */
export const Digits = ({ text }: { text: string }) => (
  <>
    {[...text].map((c, i) => (
      <Digit key={text.length - i} value={c} />
    ))}
  </>
);
