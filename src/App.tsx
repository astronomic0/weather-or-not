import { useEffect, useState } from 'react';
import { Hero } from './hero/Hero';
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

export function App() {
  const [settings, update] = useSettings();
  const systemDark = useDark();
  const [themes] = usePersisted('themes', parseThemes);
  const [help, setHelp] = useState(false);
  const [place, setPlace] = usePersisted('place', parsePlace);
  const [choosing, setChoosing] = useState(false);
  const [metric, setMetric] = usePersisted<Metric>('metric', (raw) => METRICS.find((m) => m === raw) ?? 'Temp');
  /** Which way the next number slides in. */
  const [from, setFrom] = useState(1);
  const { state, retry } = useWeather(place);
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
  const step = (direction: number) => {
    const next = METRICS[METRICS.indexOf(metric) + direction];
    if (next) show(next);
  };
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
    arrowleft: () => step(-1),
    arrowright: () => step(1),
    '?': () => setHelp(true),
    ...Object.fromEntries(METRICS.map((name, i) => [String(i + 1), () => show(name)])),
  });
  useSwipe((direction) => {
    const next = METRICS[METRICS.indexOf(metric) + direction];
    if (next) go(next);
  });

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
        <nav className="tabs chrome" aria-label="Measure">
          {METRICS.map((name, i) => (
            <button key={name} className="text" aria-current={name === metric ? 'page' : undefined} title={`${name} (${i + 1})`} onClick={() => go(name)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      <div key={metric} className="screen" style={{ '--from': from } as React.CSSProperties}>
        <main>
          <Hero state={state} place={place} metric={metric} unit={settings.unit} retry={retry} choose={() => setChoosing(true)} />
        </main>
      </div>
      <footer className="chrome">
        <span className="version">v{__APP_VERSION__}</span>
        <UpdateButton />
        <nav>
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
