import { useEffect, useState } from 'react';
import { sounds } from '../lib/sound';
import { searchPlaces } from '../weather/api';
import { locate } from '../weather/locate';
import type { Place } from '../weather/model';

export function PlaceSheet({ place, full, onPick, onClose }: { place: Place | null; full: boolean; onPick: (p: Place) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState('');
  const [finding, setFinding] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && place && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose, place]);

  useEffect(() => {
    const q = query.trim();
    setFailed(false);
    if (q.length < 2) return setResults(null);
    const controller = new AbortController();
    const wait = setTimeout(() => {
      searchPlaces(q, controller.signal)
        .then(setResults)
        .catch(() => !controller.signal.aborted && setFailed(true));
    }, 300);
    return () => {
      clearTimeout(wait);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && place && onClose()}>
      <div className="sheet" role="dialog" aria-label="Choose a place">
        <div className="sheet-head">
          <h2>{place ? 'Add a place' : 'Where are you?'}</h2>
          {place && (
            <button className="pill" onClick={onClose}>
              Done
            </button>
          )}
        </div>
        <input className="name" autoFocus placeholder="Search for a city" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button
          className="chip here"
          disabled={finding}
          onClick={() => {
            setFinding(true);
            setProblem('');
            locate()
              .then(onPick)
              .catch((e: Error) => setProblem(e.message))
              .finally(() => setFinding(false));
          }}
        >
          {finding ? 'Finding you…' : 'Use my location'}
        </button>
        {problem && <p className="sub warn">{problem}</p>}
        {full && <p className="sub warn">12 places is the most. Remove one first.</p>}
        {failed && <p className="sub warn">Could not search. Check your connection.</p>}
        {results?.length === 0 && <p className="sub">No places found.</p>}
        <ul className="places">
          {results?.map((p) => (
            <li key={`${p.lat},${p.lon}`}>
              <button
                disabled={full}
                onClick={() => {
                  sounds.tap();
                  onPick(p);
                }}
              >
                <strong>{p.name}</strong>
                <span>{p.region}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="sub">Weather from Open-Meteo. Only the place you pick is sent.</p>
      </div>
    </div>
  );
}
