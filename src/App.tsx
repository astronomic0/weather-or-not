import { useEffect, useState } from 'react';
import { Hero } from './hero/Hero';
import { HourlyView } from './hero/HourlyView';
import { WeekView } from './hero/WeekView';
import { PlaceSheet } from './hero/PlaceSheet';
import { ACCENTS } from './lib/settings';
import { setSound, sounds } from './lib/sound';
import { useDark } from './lib/useDark';
import { usePersisted } from './lib/usePersisted';
import { useSettings } from './lib/useSettings';
import { useSwipe } from './lib/useSwipe';
import { BUILT_IN, isDark, parseThemes, resolveTheme, textOn } from './theme/themes';
import { HelpSheet } from './ui/HelpSheet';
import { useShortcuts } from './ui/useShortcuts';
import { UpdateButton } from './UpdateButton';
import { METRICS, parsePlace, type Metric } from './weather/model';
import { useWeather } from './weather/useWeather';

const MODES = ['Now', 'Hourly', 'Week'] as const;
type Mode = (typeof MODES)[number];

export function App() {
  const [settings, update] = useSettings();
  const systemDark = useDark();
  const [themes] = usePersisted('themes', parseThemes);
  const [help, setHelp] = useState(false);
  const [place, setPlace] = usePersisted('place', parsePlace);
  const [choosing, setChoosing] = useState(false);
  const [metric, setMetric] = usePersisted<Metric>('metric', (raw) => METRICS.find((m) => m === raw) ?? 'Temp');
  const [mode, setMode] = usePersisted<Mode>('mode', (raw) => MODES.find((m) => m === raw) ?? 'Now');
  const [hour, setHour] = useState(0);
  /** Which way the next screen slides in. */
  const [from, setFrom] = useState(1);
  const { state, retry } = useWeather(place);
  const weather = 'saved' in state ? (state.saved?.weather ?? null) : null;
  // A different place starts again at now.
  useEffect(() => {
    setHour(0);
  }, [place?.lat, place?.lon]);
  // First launch: ask where before showing anything.
  const picking = choosing || !place;

  const theme = resolveTheme(settings.theme, themes, systemDark);
  const color = ACCENTS[settings.accent]?.color ?? theme.accent;

  setSound(settings.sound, settings.pack);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = isDark(theme.bg) ? 'dark' : 'light';
    root.style.setProperty('--bg', theme.bg);
    root.style.setProperty('--ink', theme.ink);
    root.style.setProperty('--accent', color);
    root.style.setProperty('--on-accent', textOn(color));
  }, [theme.bg, theme.ink, color]);

  const show = (next: Metric) => {
    if (next === metric) return;
    setFrom(METRICS.indexOf(next) > METRICS.indexOf(metric) ? 1 : -1);
    setMetric(next);
  };
  const go = (next: Metric) => {
    if (next === metric) return;
    show(next);
    sounds.tap();
  };
  const showMode = (next: Mode) => {
    if (next === mode) return;
    setFrom(MODES.indexOf(next) > MODES.indexOf(mode) ? 1 : -1);
    setMode(next);
  };
  const goMode = (next: Mode) => {
    if (next === mode) return;
    showMode(next);
    sounds.tap();
  };
  /** Arrow keys and swipes: the measure on Now, the hour on Hourly. */
  const step = (direction: number) => {
    if (mode === 'Hourly') {
      const last = (weather?.hours.length ?? 1) - 1;
      const next = Math.max(0, Math.min(last, hour + direction));
      if (next !== hour) {
        setHour(next);
        sounds.detent();
      }
    } else if (mode === 'Now') {
      const next = METRICS[METRICS.indexOf(metric) + direction];
      if (next) go(next);
    }
  };
  const toggleHours = () => update((s) => ({ hour12: !s.hour12 }));
  const toggleUnit = () => update((s) => ({ unit: s.unit === 'C' ? 'F' : 'C' }));
  const nextTheme = () =>
    update((s) => {
      const ids = ['system', ...BUILT_IN.map((t) => t.id), ...themes.map((t) => t.id)];
      return { theme: ids[(ids.indexOf(s.theme) + 1) % ids.length]!, accent: -1 };
    });
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  useShortcuts({
    u: toggleUnit,
    t: nextTheme,
    m: toggleSound,
    p: () => setChoosing(true),
    k: toggleHours,
    n: () => showMode('Now'),
    h: () => showMode('Hourly'),
    w: () => showMode('Week'),
    arrowleft: () => step(-1),
    arrowright: () => step(1),
    '?': () => setHelp(true),
    ...Object.fromEntries(METRICS.map((name, i) => [String(i + 1), () => show(name)])),
  });
  useSwipe(step);

  const text = (label: string, action: () => void, title: string) => (
    <button
      className="text"
      title={title}
      onClick={() => {
        action();
        sounds.tap();
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="app">
      <header>
        <nav className="tabs chrome" aria-label="Screen">
          {MODES.map((name) => (
            <button key={name} className="text" aria-current={name === mode ? 'page' : undefined} title={`${name} (${name[0]})`} onClick={() => goMode(name)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      <div key={mode === 'Now' ? metric : mode} className="screen" style={{ '--from': from } as React.CSSProperties}>
        <main>
          {mode === 'Now' && <Hero state={state} place={place} metric={metric} unit={settings.unit} retry={retry} choose={() => setChoosing(true)} />}
          {mode === 'Hourly' && weather && place && weather.hours.length > 0 && (
            <HourlyView weather={weather} place={place} metric={metric} hour={hour} setHour={setHour} settings={settings} color={color} body={theme.control} />
          )}
          {mode === 'Week' && weather && weather.days.length > 0 && <WeekView days={weather.days} unit={settings.unit} />}
          {mode !== 'Now' && !(weather && (mode === 'Hourly' ? weather.hours.length : weather.days.length)) && (
            <div className="stage">
              <p className="sub">{state.status === 'error' ? 'Could not load the forecast.' : 'Loading the forecast…'}</p>
              {state.status === 'error' && (
                <button className="pill" onClick={retry}>
                  Try again
                </button>
              )}
            </div>
          )}
        </main>
        {mode !== 'Week' && (
          <nav className="measures chrome" aria-label="Measure">
            {METRICS.map((name, i) => (
              <button key={name} className="text" aria-current={name === metric ? 'page' : undefined} title={`${name} (${i + 1})`} onClick={() => go(name)}>
                {name}
              </button>
            ))}
          </nav>
        )}
      </div>
      <footer className="chrome">
        <span className="version">v{__APP_VERSION__}</span>
        <UpdateButton />
        <nav>
          {text(settings.hour12 ? '12h' : '24h', toggleHours, '12 or 24 hour (K)')}
          {text(`°${settings.unit}`, toggleUnit, 'Celsius or Fahrenheit (U)')}
          {text('Theme', nextTheme, 'Next theme (T)')}
          {text(settings.sound ? 'Clicks on' : 'Clicks off', toggleSound, 'Click sounds (M)')}
          {text('?', () => setHelp(true), 'Shortcuts and what’s new (?)')}
        </nav>
      </footer>
      {picking && (
        <PlaceSheet
          place={place}
          onPick={(p) => {
            setPlace(p);
            setChoosing(false);
          }}
          onClose={() => setChoosing(false)}
        />
      )}
      {help && <HelpSheet onClose={() => setHelp(false)} />}
    </div>
  );
}
