export const ACCENTS = [
  { name: 'Signal', color: '#ff5a1f' },
  { name: 'Volt', color: '#c6f000' },
  { name: 'Sky', color: '#2fb4ff' },
  { name: 'Rose', color: '#ff4d8d' },
  { name: 'Mint', color: '#19d49b' },
  { name: 'Violet', color: '#9b7bff' },
  { name: 'Gold', color: '#ffbe0b' },
  { name: 'Chalk', color: '#a8a8b0' },
] as const;

export const PACKS = ['mechanical', 'arcade', 'soft'] as const;
export type Pack = (typeof PACKS)[number];
export const UNITS = ['C', 'F'] as const;

export interface Settings {
  /** "system", a built-in theme id, or a custom one. */
  theme: string;
  /** An entry in ACCENTS, or -1 for the theme's own accent. */
  accent: number;
  sound: boolean;
  pack: Pack;
  unit: (typeof UNITS)[number];
  hour12: boolean;
  /** Colour the background by the weather at the place on screen. */
  tint: boolean;
  /** Show the temperature in the Mac menu bar. */
  menuBar: boolean;
}

export const DEFAULTS: Settings = { theme: 'system', accent: -1, sound: true, pack: 'mechanical', unit: 'C', hour12: true, tint: true, menuBar: true };

/** Reads saved settings, falling back field by field if anything is missing or damaged. */
export function parseSettings(raw: string | null, defaults: Settings = DEFAULTS): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    saved = JSON.parse(raw ?? '{}') ?? {};
  } catch {
    // Damaged data: start from the defaults.
  }
  const accent = saved.accent;
  return {
    theme: typeof saved.theme === 'string' && /^[a-z0-9-]{1,40}$/.test(saved.theme) ? saved.theme : defaults.theme,
    accent: Number.isInteger(accent) && (accent as number) >= -1 && (accent as number) < ACCENTS.length ? (accent as number) : defaults.accent,
    sound: typeof saved.sound === 'boolean' ? saved.sound : defaults.sound,
    pack: PACKS.find((p) => p === saved.pack) ?? defaults.pack,
    unit: UNITS.find((u) => u === saved.unit) ?? defaults.unit,
    hour12: typeof saved.hour12 === 'boolean' ? saved.hour12 : defaults.hour12,
    tint: typeof saved.tint === 'boolean' ? saved.tint : defaults.tint,
    menuBar: typeof saved.menuBar === 'boolean' ? saved.menuBar : defaults.menuBar,
  };
}
