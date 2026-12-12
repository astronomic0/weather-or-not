import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../src/lib/settings';
import { makeBackup, readBackup } from '../src/presets/backup';
import { parseLooks, pickLook } from '../src/presets/model';
import { DARK } from '../src/theme/themes';
import { contrast } from '../src/theme/themes';
import { mix, skyFor, tinted, TINTS, type Sky } from '../src/theme/tint';

describe('weather tint', () => {
  it('groups weather codes into skies', () => {
    const cases: [number, boolean, Sky][] = [[0, true, 'clear'], [1, false, 'night'], [3, true, 'cloud'], [45, true, 'fog'], [63, true, 'rain'], [81, false, 'rain'], [73, true, 'snow'], [95, true, 'storm']];
    for (const [code, day, sky] of cases) expect(skyFor(code, day)).toBe(sky);
  });
  it('mixes colours', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#123456', '#ffffff', 0)).toBe('#123456');
  });
  it('keeps the numbers readable in every sky', () => {
    for (const sky of Object.keys(TINTS) as Sky[]) expect(contrast(DARK.ink, tinted(DARK, sky).bg)).toBeGreaterThan(7);
  });
});

describe('looks and backup', () => {
  it('keeps only look settings and repairs the rest', () => {
    const [look] = parseLooks([{ id: 1, name: 'x'.repeat(40), settings: { theme: 'dark', pack: 'nope', extra: 1 } }, { id: 'bad' }, null]);
    expect(look!.name).toHaveLength(24);
    expect(look!.settings).toEqual({ ...pickLook(DEFAULTS), theme: 'dark' });
  });
  it('round-trips a backup', () => {
    const store: Record<string, string> = { 'weather-or-not.settings': JSON.stringify({ ...DEFAULTS, unit: 'F' }), 'weather-or-not.last': '{"big":1}' };
    const entries = readBackup(makeBackup((k) => store[k] ?? null));
    expect(entries.map(([k]) => k)).toEqual(['weather-or-not.settings']);
    expect(JSON.parse(entries[0]![1]).unit).toBe('F');
  });
  it('refuses files that are not backups', () => {
    expect(() => readBackup('nope')).toThrow('not readable');
    expect(() => readBackup('{"app":"right-on-time","format":1,"data":{}}')).toThrow('not a Weather or Not');
  });
  it('drops bad data inside a backup', () => {
    const [, value] = readBackup(JSON.stringify({ app: 'weather-or-not', format: 1, data: { themes: [{ id: 'custom-1', bg: 'red' }] } }))[0]!;
    expect(JSON.parse(value)).toEqual([]);
  });
});
