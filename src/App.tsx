import { useEffect, useState } from 'react';
import { AirView } from './air/AirView';
import { useAir } from './air/useAir';
import { AlertsSheet } from './alerts/AlertsSheet';
import { parseAlerts } from './alerts/rules';
import { useAlerts } from './alerts/useAlerts';
import { Hero } from './hero/Hero';
import { HourlyView } from './hero/HourlyView';
import { WeekView } from './hero/WeekView';
import { PlacesView } from './places/PlacesView';
import { RadarView } from './radar/RadarView';
import { Saver } from './saver/Saver';
import { parseSaver } from './saver/model';
import { useIdle } from './lib/useIdle';
import { useMenuBar } from './useMenuBar';
import { SkyView } from './sky/SkyView';
import { PlaceSheet } from './hero/PlaceSheet';
import { parseLooks } from './presets/model';
import { StyleSheet } from './presets/StyleSheet';
import { skyFor, tinted } from './theme/tint';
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
import { MAX_PLACES, METRICS, parsePlace, parsePlaceList, samePlace, type Metric, type Place } from './weather/model';
import { useOverviews } from './weather/useOverviews';
import { useWeather } from './weather/useWeather';

const MODES = ['Now', 'Hourly', 'Week', 'Air', 'Sky', 'Places', 'Radar'] as const;
type Mode = (typeof MODES)[number];

export function App() {
  const [settings, update] = useSettings();
  const systemDark = useDark();
  const [themes, setThemes] = usePersisted('themes', parseThemes);
  const [looks, setLooks] = usePersisted('looks', parseLooks);
  const [styleOpen, setStyleOpen] = useState(false);
  const [saver, setSaver] = usePersisted('saver', parseSaver);
  const [saving, setSaving] = useState(false);
  const away = useIdle(Math.max(1, saver.after) * 60_000);
  const [help, setHelp] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alerts, setAlerts] = usePersisted('alerts', parseAlerts);
  const [place, setPlace] = usePersisted('place', parsePlace);
  const [saved, setSaved] = usePersisted('places', parsePlaceList);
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
  const { byKey, failed, retry: retryOverviews } = useOverviews(saved, mode === 'Places');
  // The place on screen is always one of the saved places (this also brings in a place chosen before v1.3.0).
  useEffect(() => {
    if (place && !saved.some((p) => samePlace(p, place)) && saved.length < MAX_PLACES) setSaved((list) => [...list, place]);
  }, [place]);
  const { state: airState, retry: retryAir } = useAir(place, mode === 'Air');
  useMenuBar(weather, place, settings.unit, settings.menuBar);
  useAlerts(place, alerts, settings.unit, settings.hour12);
  // Starts by itself only on the Now screen with nothing else open.
  useEffect(() => {
    if (away && saver.after && mode === 'Now' && !styleOpen && !alertsOpen && !help && !choosing) setSaving(true);
  }, [away]);
  const startSaver = () => {
    setSaving(true);
    // Not available everywhere; covering the window is enough there.
    void document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const full = saved.length >= MAX_PLACES;
  const addPlace = (p: Place) => {
    const known = saved.find((q) => samePlace(q, p));
    if (!known && full) return;
    if (!known) setSaved((list) => [...list, p]);
    setPlace(known ?? p);
    setChoosing(false);
    showMode('Now');
  };
  const removePlace = (p: Place) => {
    const rest = saved.filter((q) => !samePlace(q, p));
    setSaved(rest);
    if (place && samePlace(place, p)) setPlace(rest[0] ?? null);
    sounds.tap();
  };
  // First launch: ask where before showing anything.
  const picking = choosing || !place;

  const base = resolveTheme(settings.theme, themes, systemDark);
  const theme = settings.tint && weather ? tinted(base, skyFor(weather.code, weather.isDay)) : base;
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
    p: () => showMode('Places'),
    r: () => showMode('Radar'),
    q: () => showMode('Air'),
    s: () => showMode('Sky'),
    k: toggleHours,
    b: () => setAlertsOpen(true),
    ',': () => setStyleOpen(true),
    z: startSaver,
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
        {mode === 'Places' ? (
        <PlacesView
          places={saved}
          current={place}
          overviews={byKey}
          failed={failed}
          retry={retryOverviews}
          settings={settings}
          theme={theme}
          color={color}
          open={(p) => addPlace(p)}
          remove={removePlace}
          search={() => setChoosing(true)}
          found={addPlace}
        />
        ) : mode === 'Sky' ? (
          place && weather ? (
            <SkyView weather={weather} lat={place.lat} lon={place.lon} hour12={settings.hour12} />
          ) : (
            <main>
              <div className="stage">
                <p className="sub">{place ? 'Loading the forecast…' : 'Choose a place first.'}</p>
              </div>
            </main>
          )
        ) : mode === 'Air' ? (
          place ? (
            <AirView state={airState} retry={retryAir} uv={weather ? weather.uv : null} place={place} />
          ) : (
            <main>
              <div className="stage">
                <p className="sub">Choose a place first.</p>
              </div>
            </main>
          )
        ) : mode === 'Radar' ? (
          <main className="full">
            {place ? (
              <RadarView place={place} places={saved} dark={isDark(theme.bg)} hour12={settings.hour12} />
            ) : (
              <div className="stage">
                <p className="sub">Choose a place first.</p>
              </div>
            )}
          </main>
        ) : (
        <main>
          {mode === 'Now' && <Hero state={state} place={place} metric={metric} unit={settings.unit} retry={retry} choose={() => setChoosing(true)} showPlaces={() => goMode('Places')} />}
          {mode === 'Hourly' && weather && place && weather.hours.length > 0 && (
            <HourlyView weather={weather} place={place} metric={metric} hour={hour} setHour={setHour} settings={settings} color={color} body={theme.control} />
          )}
          {mode === 'Week' && weather && weather.days.length > 0 && <WeekView days={weather.days} unit={settings.unit} />}
          {(mode === 'Hourly' || mode === 'Week') && !(weather && (mode === 'Hourly' ? weather.hours.length : weather.days.length)) && (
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
        )}
        {(mode === 'Now' || mode === 'Hourly') && (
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
          {text('Alerts', () => setAlertsOpen(true), 'Notifications (B)')}
          {text(`°${settings.unit}`, toggleUnit, 'Celsius or Fahrenheit (U)')}
          {text('Style', () => setStyleOpen(true), 'Themes, sounds, looks and backup (,)')}
          {text('Theme', nextTheme, 'Next theme (T)')}
          {text(settings.sound ? 'Clicks on' : 'Clicks off', toggleSound, 'Click sounds (M)')}
          {text('?', () => setHelp(true), 'Shortcuts and what’s new (?)')}
        </nav>
      </footer>
      {picking && (
        <PlaceSheet
          place={place}
          full={full}
          onPick={addPlace}
          onClose={() => setChoosing(false)}
        />
      )}
      {alertsOpen && (
        <AlertsSheet settings={alerts} change={(patch) => setAlerts((a) => ({ ...a, ...patch }))} placeName={place?.name ?? null} onClose={() => setAlertsOpen(false)} />
      )}
      {styleOpen && (
        <StyleSheet settings={settings} update={update} theme={base} themes={themes} setThemes={setThemes} saver={saver} setSaver={setSaver} startSaver={startSaver} looks={looks} setLooks={setLooks} onClose={() => setStyleOpen(false)} />
      )}
      {saving && <Saver face={saver.face} weather={weather} place={place} unit={settings.unit} onClose={() => setSaving(false)} />}
      {help && <HelpSheet onClose={() => setHelp(false)} />}
    </div>
  );
}
