import { useEffect, useRef, useState } from 'react';
import { PACKS, type Settings } from '../lib/settings';
import { sounds } from '../lib/sound';
import { BUILT_IN, COLOR_NAMES, contrast, type Theme } from '../theme/themes';
import { makeBackup, readBackup } from './backup';
import { FACES, WAITS, type SaverConfig } from '../saver/model';
import { MAX_LOOKS, nextId, pickLook, type Look } from './model';

const TITLE = { mechanical: 'Mechanical', arcade: 'Arcade', soft: 'Soft' };

interface Props {
  settings: Settings;
  update: (change: (s: Settings) => Partial<Settings>) => void;
  /** The theme before the weather tint, which is what gets edited. */
  theme: Theme;
  themes: Theme[];
  setThemes: (change: (list: Theme[]) => Theme[]) => void;
  saver: SaverConfig;
  setSaver: (change: (s: SaverConfig) => SaverConfig) => void;
  startSaver: () => void;
  looks: Look[];
  setLooks: (change: (list: Look[]) => Look[]) => void;
  onClose: () => void;
}

export function StyleSheet({ settings, update, theme, themes, setThemes, saver, setSaver, startSaver, looks, setLooks, onClose }: Props) {
  const [lookName, setLookName] = useState('');
  const [message, setMessage] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const editing = themes.find((t) => t.id === settings.theme);

  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);

  const chip = (active: boolean, label: string, action: () => void, key = label) => (
    <button
      key={key}
      className={active ? 'chip active' : 'chip'}
      aria-pressed={active}
      onClick={() => {
        action();
        sounds.tap();
      }}
    >
      {label}
    </button>
  );

  const choose = (id: string) => {
    update(() => ({ theme: id, accent: -1 }));
    sounds.press();
  };
  const swatch = (t: Theme) => (
    <button key={t.id} className="swatch" aria-pressed={settings.theme === t.id} onClick={() => choose(t.id)} style={{ background: t.bg, color: t.ink }}>
      <span style={{ background: t.accent }} />
      {t.name}
    </button>
  );
  const makeCustom = () => {
    const id = `custom-${Date.now().toString(36)}`;
    setThemes((list) => [...list, { ...theme, id, name: `My theme ${list.length + 1}` }]);
    update(() => ({ theme: id, accent: -1 }));
  };
  const editTheme = (change: Partial<Theme>) => setThemes((list) => list.map((t) => (t.id === editing!.id ? { ...t, ...change } : t)));

  const download = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([makeBackup((k) => localStorage.getItem(k))], { type: 'application/json' }));
    link.download = 'weather-or-not-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const upload = async (chosen: File) => {
    try {
      if (chosen.size > 1_000_000) throw new Error('That file is too big to be a backup.');
      const entries = readBackup(await chosen.text());
      if (!confirm('Replace your settings, themes, looks, alerts and places with the ones in this file?')) return;
      for (const [key, value] of entries) localStorage.setItem(key, value);
      location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not import that file.');
    }
  };

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Style">
        <div className="sheet-head">
          <h2>Style</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>

        <h3>Theme</h3>
        <div className="swatches">
          <button className="swatch auto" aria-pressed={settings.theme === 'system'} onClick={() => choose('system')}>
            <span />
            Auto
          </button>
          {[...BUILT_IN, ...themes].map(swatch)}
        </div>
        <div className="chips left">
          {chip(settings.tint, 'Tint with the weather', () => update((s) => ({ tint: !s.tint })))}
          {chip(false, '+ Make my own from this', makeCustom)}
        </div>
        <p className="sub">Tint washes the background with the sky at the place you are looking at: warm for sun, blue for rain, violet for storms.</p>

        {editing && (
          <div className="colors">
            <input className="name" aria-label="Theme name" maxLength={24} value={editing.name} onChange={(e) => editTheme({ name: e.target.value })} />
            {COLOR_NAMES.map(({ key, label }) => (
              <label key={key}>
                <input type="color" value={editing[key]} onChange={(e) => editTheme({ [key]: e.target.value })} />
                {label}
              </label>
            ))}
            {contrast(editing.ink, editing.bg) < 3 && <p className="warn">The numbers will be hard to read on this background.</p>}
            <div className="chips left">
              {chip(false, 'Delete theme', () => {
                setThemes((list) => list.filter((t) => t.id !== editing.id));
                update(() => ({ theme: 'system' }));
              })}
            </div>
          </div>
        )}

        <h3>Sounds</h3>
        <div className="chips left">
          {PACKS.map((p) =>
            chip(settings.pack === p, TITLE[p], () => {
              update(() => ({ pack: p }));
              sounds.ring(p);
            }),
          )}
          {chip(settings.sound, 'Clicks', () => update((s) => ({ sound: !s.sound })))}
        </div>

        <h3>Screensaver</h3>
        <div className="chips left">
          {FACES.map((f) => chip(saver.face === f, f, () => setSaver((s) => ({ ...s, face: f }))))}
        </div>
        <div className="chips left">
          {WAITS.map((w) => chip(saver.after === w, w === 0 ? 'Never start by itself' : `After ${w} min`, () => setSaver((s) => ({ ...s, after: w }))))}
          {chip(false, 'Start now', () => {
            onClose();
            startSaver();
          })}
        </div>
        <p className="sub">Drift moves the temperature slowly around, Sky plays the weather behind it, Week shows seven days. Any key or click ends it. It starts by itself only from the Now screen.</p>
        {window.desktop && (
          <>
            <h3>Menu bar</h3>
            <div className="chips left">{chip(settings.menuBar, 'Temperature in the menu bar', () => update((s) => ({ menuBar: !s.menuBar })))}</div>
          </>
        )}

        <h3>My looks</h3>
        <p className="sub">A look saves the theme, tint, sounds, units and time format together.</p>
        <div className="chips left">
          {looks.map((l) => (
            <span key={l.id} className="pair">
              {chip(false, l.name, () => update(() => l.settings), String(l.id))}
              <button className="chip" aria-label={`Delete look ${l.name}`} onClick={() => setLooks((list) => list.filter((x) => x.id !== l.id))}>
                ×
              </button>
            </span>
          ))}
        </div>
        <form
          className="chips left"
          onSubmit={(e) => {
            e.preventDefault();
            if (looks.length >= MAX_LOOKS) return;
            setLooks((list) => [...list, { id: nextId(list), name: lookName.trim() || `Look ${nextId(list)}`, settings: pickLook(settings) }]);
            setLookName('');
            sounds.press();
          }}
        >
          <input className="name" aria-label="Look name" placeholder="Name this look" maxLength={24} value={lookName} onChange={(e) => setLookName(e.target.value)} />
          <button className="chip" disabled={looks.length >= MAX_LOOKS}>
            Save look
          </button>
        </form>

        <h3>Backup</h3>
        <div className="chips left">
          {chip(false, 'Export to a file', download)}
          {chip(false, 'Import a file', () => file.current!.click())}
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              if (chosen) void upload(chosen);
            }}
          />
        </div>
        {message && (
          <p className="warn" role="alert">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
