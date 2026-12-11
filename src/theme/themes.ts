export interface Colors {
  bg: string;
  ink: string;
  accent: string;
  /** The body of the 3D dial and buttons. */
  control: string;
  ocean: string;
  land: string;
}

export interface Theme extends Colors {
  id: string;
  name: string;
}

export const COLOR_NAMES: { key: keyof Colors; label: string }[] = [
  { key: 'bg', label: 'Background' },
  { key: 'ink', label: 'Numbers and text' },
  { key: 'accent', label: 'Accent' },
  { key: 'control', label: 'Dial and buttons' },
  { key: 'ocean', label: 'Globe ocean' },
  { key: 'land', label: 'Globe land' },
];

const theme = (id: string, name: string, bg: string, ink: string, accent: string, control: string, ocean: string, land: string): Theme => ({
  id, name, bg, ink, accent, control, ocean, land,
});

export const LIGHT = theme('light', 'Light', '#f1efea', '#141416', '#ff5a1f', '#e4e1da', '#b9cbd8', '#f6f2e8');
export const DARK = theme('dark', 'Dark', '#0d0d0f', '#f4f2ed', '#ff5a1f', '#34343b', '#1d2230', '#8c93a6');

export const BUILT_IN: Theme[] = [
  LIGHT,
  DARK,
  theme('terminal', 'Terminal', '#04110a', '#7dffa8', '#d6ff3d', '#12301f', '#06241a', '#2f8f5b'),
  theme('sunset', 'Sunset', '#2a1033', '#ffe9d6', '#ff6b5e', '#4a2158', '#3a1747', '#e8896a'),
  theme('ocean', 'Ocean', '#062a3f', '#e6f7ff', '#35d6c9', '#0f4462', '#0a3a56', '#5fb0b7'),
  theme('bubblegum', 'Bubblegum', '#ffe3ef', '#4a0d2e', '#ff3d8a', '#ffc2da', '#ffb7d3', '#fff5f9'),
  theme('lime', 'Lime', '#d9ff43', '#16240a', '#1d5cff', '#c3ec2c', '#b6dd2a', '#f6ffd6'),
  theme('mono', 'Mono', '#000000', '#ffffff', '#ffffff', '#222222', '#111111', '#777777'),
];

export const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

/** Custom themes can come from an imported file, so every value is checked. */
export function parseThemes(raw: unknown): Theme[] {
  return (Array.isArray(raw) ? raw : []).filter(
    (t): t is Theme =>
      typeof t?.id === 'string' && t.id.startsWith('custom-') && typeof t.name === 'string' && COLOR_NAMES.every(({ key }) => isColor(t[key])),
  );
}

export function resolveTheme(id: string, custom: Theme[], systemDark: boolean): Theme {
  return [...BUILT_IN, ...custom].find((t) => t.id === id) ?? (systemDark ? DARK : LIGHT);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

export const isDark = (hex: string) => contrast(hex, '#ffffff') > contrast(hex, '#000000');
/** Black or white, whichever reads better on the given colour. */
export const textOn = (hex: string) => (contrast(hex, '#141416') >= contrast(hex, '#ffffff') ? '#141416' : '#ffffff');
