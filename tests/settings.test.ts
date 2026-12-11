import { describe, expect, it } from 'vitest';
import { DEFAULTS, parseSettings } from '../src/lib/settings';
import { BUILT_IN, isColor, parseThemes, resolveTheme } from '../src/theme/themes';

describe('parseSettings', () => {
  it('uses the defaults for missing or damaged data', () => {
    expect(parseSettings(null)).toEqual(DEFAULTS);
    expect(parseSettings('not json')).toEqual(DEFAULTS);
  });
  it('keeps valid fields and replaces invalid ones one by one', () => {
    const s = parseSettings(JSON.stringify({ unit: 'F', sound: 'yes', accent: 99, pack: 'soft' }));
    expect(s).toMatchObject({ unit: 'F', sound: true, accent: -1, pack: 'soft' });
  });
});

describe('themes', () => {
  it('every built-in colour is a valid hex colour', () => {
    for (const t of BUILT_IN) expect([t.bg, t.ink, t.accent, t.control].every(isColor)).toBe(true);
  });
  it('drops malformed custom themes', () => {
    expect(parseThemes([{ id: 'custom-1', name: 'x', bg: 'red' }, null, 5])).toEqual([]);
  });
  it('falls back to light or dark by the system setting', () => {
    expect(resolveTheme('system', [], true).id).toBe('dark');
    expect(resolveTheme('nope', [], false).id).toBe('light');
  });
});
